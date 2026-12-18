import { createECDH, createHmac } from 'node:crypto';
import webpush from 'web-push';
import { db } from './db';
import { env } from './env';

/**
 * Web push (sale alerts on phones and computers).
 * The VAPID key pair is derived from SESSION_SECRET, so no extra setting is needed in Vercel.
 * Changing SESSION_SECRET changes the keys; installed apps then re-subscribe the next time they open.
 */
let keys: { publicKey: string; privateKey: string } | null = null;
export function vapidKeys() {
  if (!keys) {
    const priv = createHmac('sha256', env.sessionSecret).update('al-vapid-v1').digest();
    const ecdh = createECDH('prime256v1');
    ecdh.setPrivateKey(priv);
    keys = { publicKey: ecdh.getPublicKey().toString('base64url'), privateKey: priv.toString('base64url') };
  }
  return keys;
}

export type PushSub = { endpoint: string; keys: { p256dh: string; auth: string } };
export type PushMsg = { title: string; body: string; url?: string; tag?: string };

export function validSub(x: unknown): x is PushSub {
  const s = x as PushSub;
  return !!s && typeof s.endpoint === 'string' && /^https:\/\//.test(s.endpoint) && s.endpoint.length < 1000
    && !!s.keys && typeof s.keys.p256dh === 'string' && typeof s.keys.auth === 'string'
    && s.keys.p256dh.length < 200 && s.keys.auth.length < 100;
}

/** Sends one alert to every device of a user. Devices that unsubscribed are removed. Never throws. */
export async function pushToUser(userId: string, msg: PushMsg): Promise<number> {
  try {
    const r = await db().from('push_subs').select('endpoint,p256dh,auth').eq('user_id', userId);
    if (r.error || !r.data?.length) return 0;
    const k = vapidKeys();
    const opts = { vapidDetails: { subject: env.appUrl.startsWith('https') ? env.appUrl : 'mailto:alerts@example.com', publicKey: k.publicKey, privateKey: k.privateKey }, TTL: 6 * 3600, urgency: 'high' as const };
    let sent = 0;
    await Promise.all(r.data.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), opts);
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410 || code === 403) await db().from('push_subs').delete().eq('endpoint', s.endpoint);
        else console.error('push', code, (e as Error).message);
      }
    }));
    return sent;
  } catch (e) {
    console.error('push', (e as Error).message);
    return 0;
  }
}

/** Text of a new-sale alert. */
export function saleMsg(s: { total: number; currency: string; store: string; city: string; country: string; items: { n: string }[] }): PushMsg {
  const money = `${s.currency || '$'}${(+s.total || 0).toFixed(2)}`;
  const where = [s.city, s.country].filter(Boolean).join(', ');
  const item = (s.items?.[0]?.n || '').slice(0, 60);
  return {
    title: `New sale · ${money}`,
    body: [s.store && s.store !== 'Unknown' ? s.store : '', where, item].filter(Boolean).join(' · ') || 'Open A&L to see it on the globe.',
    url: '/app',
    tag: 'sale',
  };
}

/**
 * Text of an alert for an Etsy email that is not a sale: a buyer message, a case, money on its way,
 * a refund, a review or an account warning. Returns null for emails that need no ping (bills, statements).
 */
export function inboxMsg(x: { c: string; l: string; title: string; p: string; isCase: boolean; closed: boolean; ord: string; key: string },
  store: string, deposit: { amount: number; currency: string } | null): PushMsg | null {
  const shop = store && store !== 'Unknown' ? store : '';
  const join = (...a: string[]) => a.filter(Boolean).join(' · ').slice(0, 180);
  const ord = x.ord ? 'Order #' + x.ord : '';
  const url = '/app#inbox';
  if (x.c === 'msg') {
    const who = (x.title.match(/^Message from (.+)$/i) || [])[1] || '';
    return { title: who ? `New message · ${who.slice(0, 40)}` : 'New message from a buyer', body: join(shop, x.p || x.title) || 'Open A&L to read it.', url, tag: 'msg-' + x.key };
  }
  if (x.c === 'pay') {
    const money = deposit ? `${deposit.currency || '$'}${deposit.amount.toFixed(2)}` : '';
    return { title: money ? `Money on its way · ${money}` : 'Money on its way', body: join(shop, x.title) || 'Etsy sent a deposit to your bank.', url, tag: 'pay-' + x.key };
  }
  if (x.c === 'case' && x.isCase) {
    if (x.closed) return { title: 'Case closed', body: join(shop, ord) || 'A buyer case was closed.', url, tag: 'case-' + x.key };
    return { title: 'New case opened', body: join(shop, ord, x.p || x.title) || 'A buyer opened a case. Answer it fast.', url, tag: 'case-' + x.key };
  }
  if (x.c === 'case') return { title: /refund/i.test(x.title) ? 'Refund' : 'Order canceled', body: join(shop, x.title), url, tag: 'ref-' + x.key };
  if (x.c === 'rev') return { title: x.l === 'r' ? 'Low review, check it' : 'New review', body: join(shop, x.title), url, tag: 'rev-' + x.key };
  if (x.c === 'acct' && x.l === 'u') return { title: 'Etsy account alert', body: join(shop, x.title), url, tag: 'acct-' + x.key };
  return null;
}

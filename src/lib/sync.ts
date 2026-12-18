import { db, ok } from './db';
import { decrypt } from './crypto';
import { accessToken, getMail, listIds, type Mail } from './google';
import { geocode } from './geo';
import { inboxMsg, pushToUser, saleMsg } from './push';
import { classifyEtsy, fromEtsy, parseDeposit, parseRefund, parseSale, parseShipped, shopOf, bodyOf } from './parse';

/** Gmail searches, the same ones the Apps Script used. */
const QUERIES: { kind: Kind; q: string; max: number }[] = [
  { kind: 'sale', q: 'from:(etsy.com) subject:("made a sale" OR "first sale")', max: 5000 },
  { kind: 'refund', q: 'from:(etsy.com) subject:(refund) newer_than:400d', max: 500 },
  { kind: 'shipped', q: 'from:(etsy.com) subject:("shipping notification" OR "Order Shipped") newer_than:120d', max: 1000 },
  { kind: 'deposit', q: 'from:(etsy.com) subject:(deposit OR "on its way" OR "on the way" OR payout) newer_than:400d', max: 500 },
  { kind: 'inbox', q: 'from:(etsy.com) newer_than:45d -subject:("made a sale") -subject:("first sale")', max: 500 },
];
type Kind = 'sale' | 'refund' | 'shipped' | 'deposit' | 'inbox';

export type Account = { id: string; user_id: string; email: string; refresh_token_enc: string; home_store: string; import_done?: boolean };

const PARALLEL = 8;
const GEO_PER_RUN = 12;
/** Sales and other Etsy emails older than this get no push alert (the first import reads years of history). */
const PUSH_MAX_AGE = 3 * 3600_000;

/**
 * Reads new Etsy emails of one Gmail account into the database, until `deadline` (ms timestamp).
 * Newest emails first, so a seller's first import shows recent sales within seconds.
 * Returns how many new sales were added and whether emails are still waiting.
 */
export async function syncAccount(acc: Account, deadline: number, quick = false): Promise<{ added: number; more: boolean }> {
  const D = db();
  let tok: string;
  try {
    tok = await accessToken(decrypt(acc.refresh_token_enc));
  } catch (e) {
    const code = (e as { code?: string }).code;
    await D.from('gmail_accounts').update({ last_error: code === 'invalid_grant' ? 'reconnect' : String((e as Error).message).slice(0, 200) }).eq('id', acc.id);
    return { added: 0, more: false };
  }

  // 1. Which Etsy emails exist, and which are new.
  const kinds = new Map<string, { kinds: Set<Kind>; threadId: string }>();
  const order: string[] = [];
  // quick: after the first import, only the last 3 days (a few list calls instead of thousands of ids)
  for (const { kind, q, max } of QUERIES) {
    for (const m of await listIds(tok, quick ? `${q} newer_than:3d` : q, quick ? 100 : max)) {
      let x = kinds.get(m.id);
      if (!x) { x = { kinds: new Set(), threadId: m.threadId }; kinds.set(m.id, x); order.push(m.id); }
      x.kinds.add(kind);
    }
  }
  const seen = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const rows = (ok(await D.from('processed').select('msg_id').eq('account_id', acc.id).range(from, from + 999)) || []) as { msg_id: string }[];
    rows.forEach((r) => seen.add(r.msg_id));
    if (rows.length < 1000) break;
  }
  const todo = order.filter((id) => !seen.has(id));

  // 2. Read them, a few at a time, until the time is up.
  let home = acc.home_store, added = 0, i = 0, geoLeft = GEO_PER_RUN;
  while (i < todo.length && Date.now() < deadline) {
    const batch = todo.slice(i, i + PARALLEL);
    i += batch.length;
    const mails = await Promise.all(batch.map((id) => getMail(tok, id).catch(() => null)));
    const done: string[] = [];
    for (let k = 0; k < batch.length; k++) {
      const m = mails[k];
      if (!m) continue; // try again next time
      if (!fromEtsy(m.from, m.auth)) { done.push(m.id); continue; } // fake "Etsy" email: never read it
      const info = kinds.get(batch[k])!;
      let keep = true;
      try {
        if (info.kinds.has('sale')) {
          const r = await saveSale(acc, m, home, geoLeft > 0);
          if (r.geo) geoLeft--;
          if (r.home && !home) { home = r.home; await D.from('gmail_accounts').update({ home_store: home }).eq('id', acc.id); await D.from('orders').update({ store: home }).eq('account_id', acc.id).eq('store', 'Unknown'); }
          if (r.added) added++;
        }
        if (info.kinds.has('refund')) keep = (await saveRefund(acc, m)) && keep;
        if (info.kinds.has('shipped')) await saveShipped(acc, m);
        if (info.kinds.has('deposit')) await saveDeposit(acc, m, home);
        if (info.kinds.has('inbox')) await saveInbox(acc, m, home);
      } catch (e) {
        console.error('sync message', acc.id, batch[k], (e as Error).message);
        keep = false;
      }
      if (keep) done.push(m.id);
    }
    if (done.length) ok(await D.from('processed').upsert(done.map((msg_id) => ({ account_id: acc.id, msg_id }))));
  }

  // 3. Orders whose city was not placed on the map yet (the free geocoder allows one city per second).
  if (geoLeft > 0 && Date.now() < deadline) {
    const miss = ok(await D.from('orders').select('order_id,city,country').eq('account_id', acc.id).is('lat', null).neq('city', '').limit(geoLeft));
    for (const o of miss as { order_id: string; city: string; country: string }[]) {
      if (Date.now() > deadline) break;
      const g = await geocode(o.city, o.country);
      if (g) await D.from('orders').update({ lat: g[0], lng: g[1] }).eq('user_id', acc.user_id).eq('order_id', o.order_id);
    }
  }

  const more = i < todo.length;
  await D.from('gmail_accounts').update({ last_sync: new Date().toISOString(), ...(quick ? {} : { import_done: !more }), last_error: '' }).eq('id', acc.id);
  return { added, more };
}

async function saveSale(acc: Account, m: Mail, home: string, mayGeocode: boolean) {
  const s = parseSale(m);
  if (!s) return { added: false, geo: false, home: '' };
  const store = s.store || home || 'Unknown';
  const D = db();
  const old = await D.from('orders').select('order_id').eq('user_id', acc.user_id).eq('order_id', s.id).maybeSingle();
  if (old.data) return { added: false, geo: false, home: s.store };
  const g = mayGeocode && s.city ? await geocode(s.city, s.country) : null;
  ok(await D.from('orders').upsert({
    user_id: acc.user_id, order_id: s.id, account_id: acc.id, t: m.date.toISOString(), store,
    total: s.total, currency: s.currency, tax: s.tax, city: s.city, country: s.country,
    lat: g ? g[0] : null, lng: g ? g[1] : null, items: s.items, buyer: s.buyer, supplier_msg: s.sm,
  }));
  // Sale alert on the seller's phones and computers (only for fresh sales, not while importing history).
  if (Date.now() - m.date.getTime() < PUSH_MAX_AGE) await pushToUser(acc.user_id, saleMsg({ ...s, store }));
  return { added: true, geo: !!(mayGeocode && s.city), home: s.store };
}

/** Returns false when the order is not in the database yet, so the email is read again next time. */
async function saveRefund(acc: Account, m: Mail): Promise<boolean> {
  const r = parseRefund(m);
  if (!r) return true;
  const D = db();
  const o = await D.from('orders').select('total').eq('user_id', acc.user_id).eq('order_id', r.id).maybeSingle();
  if (!o.data) return Date.now() - m.date.getTime() > 400 * 864e5;
  ok(await D.from('orders').update({ refund: r.amount || o.data.total }).eq('user_id', acc.user_id).eq('order_id', r.id));
  return true;
}

async function saveShipped(acc: Account, m: Mail) {
  const x = parseShipped(m);
  if (!x) return;
  ok(await db().from('shipped').upsert({ user_id: acc.user_id, order_id: x.id, account_id: acc.id, t: m.date.toISOString(), trk: x.trk }));
}

async function saveDeposit(acc: Account, m: Mail, home: string) {
  const d = parseDeposit(m);
  if (!d) return;
  ok(await db().from('deposits').upsert({
    user_id: acc.user_id, msg_id: m.id, account_id: acc.id, t: m.date.toISOString(),
    amount: d.amount, currency: d.currency, store: d.store || home || 'Unknown',
  }));
}

/** A buyer conversation (one Gmail thread) or a case (one order) is one item; a newer email moves it up as new. */
async function saveInbox(acc: Account, m: Mail, home: string) {
  const x = classifyEtsy(m);
  if (!x) return;
  const key = x.c === 'msg' ? 'T' + m.threadId : x.isCase ? 'C' + (x.ord || m.threadId) : m.id;
  const D = db();
  const old = (await D.from('inbox').select('t,closed').eq('user_id', acc.user_id).eq('item_key', key).maybeSingle()).data;
  const closed = !!(x.closed || old?.closed);
  if (old && new Date(old.t).getTime() >= m.date.getTime() && closed === old.closed) return;
  let title = x.title, level = x.l;
  if (closed && x.isCase) { level = 'i'; title = 'Case closed' + (x.ord ? ' · Order #' + x.ord : ''); }
  const mail = m.messageId
    ? `https://mail.google.com/mail/?authuser=${encodeURIComponent(acc.email)}#search/rfc822msgid%3A${encodeURIComponent(m.messageId)}`
    : '';
  const newer = !old || new Date(old.t).getTime() < m.date.getTime();
  const store = shopOf(bodyOf(m)) || home || '';
  ok(await D.from('inbox').upsert({
    user_id: acc.user_id, item_key: key, account_id: acc.id,
    t: (newer ? m.date : new Date(old!.t)).toISOString(),
    store, level, type: x.c, title, preview: x.p, link: x.link, mail_link: mail,
    closed, done: closed && x.isCase ? true : newer ? false : undefined,
  }));
  // Alert on the seller's phones: a new buyer message, case, deposit, refund, review or account warning.
  // Each email is read once (the processed table), so one email gives at most one alert.
  if ((newer || (closed && !old?.closed)) && Date.now() - m.date.getTime() < PUSH_MAX_AGE) {
    const msg = inboxMsg({ ...x, closed, key }, store, x.c === 'pay' ? parseDeposit(m) : null);
    if (msg) await pushToUser(acc.user_id, msg);
  }
}

/** Syncs every Gmail account of one seller (the dashboard's refresh button and the first import). */
export async function syncUser(userId: string, seconds = 45) {
  const deadline = Date.now() + seconds * 1000;
  const accs = ok(await db().from('gmail_accounts').select('id,user_id,email,refresh_token_enc,home_store').eq('user_id', userId)) as Account[];
  let added = 0, more = false;
  for (const a of accs) {
    if (Date.now() > deadline) { more = true; break; }
    const r = await syncAccount(a, deadline);
    added += r.added;
    more = more || r.more;
  }
  return { added, more };
}

/**
 * Called when the open dashboard asks for data (every 30 s): Gmails not checked for `staleSec`
 * get a quick look at the last 3 days, so a new sale shows within a minute even without the scheduler.
 */
export async function freshen(userId: string, staleSec = 60, seconds = 9) {
  const D = db();
  const deadline = Date.now() + seconds * 1000;
  const cut = new Date(Date.now() - staleSec * 1000).toISOString();
  const accs = ok(await D.from('gmail_accounts').select('id,user_id,email,refresh_token_enc,home_store,import_done,last_sync')
    .eq('user_id', userId).eq('import_done', true).neq('last_error', 'reconnect').or(`last_sync.is.null,last_sync.lt.${cut}`)) as Account[];
  let added = 0;
  for (const a of accs) {
    if (Date.now() > deadline - 1500) break;
    // claim it first, so the next poll (or another tab) doesn't check the same Gmail at the same time
    await D.from('gmail_accounts').update({ last_sync: new Date().toISOString() }).eq('id', a.id);
    try { added += (await syncAccount(a, deadline, true)).added; } catch (e) { console.error('freshen', a.id, (e as Error).message); }
  }
  return added;
}

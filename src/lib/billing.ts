import { createHmac, timingSafeEqual } from 'node:crypto';
import { db } from '@/lib/db';
import { musicAccess } from '@/lib/music';

/**
 * Subscriptions run on Paddle (merchant of record): card at checkout, 14 days free, then $12 a month.
 * Settings in Vercel (payment stays OFF, and everyone gets in, until all four are set):
 *   PADDLE_ENV             sandbox (testing, no real money) or production
 *   PADDLE_CLIENT_TOKEN    Developer tools > Authentication > client-side token (starts test_ or live_)
 *   PADDLE_PRICE_ID        the $12/month price with the 14-day trial (starts pri_)
 *   PADDLE_WEBHOOK_SECRET  Developer tools > Notifications > the destination's secret key (starts pdl_ntfset_)
 * FREE_EMAILS (optional, comma-separated) get in without paying.
 */
const clean = (n: string) => (process.env[n] || '').trim().replace(/^["']|["']$/g, '').trim();
export const paddle = () => ({
  env: clean('PADDLE_ENV') === 'production' ? 'production' : 'sandbox',
  token: clean('PADDLE_CLIENT_TOKEN'),
  price: clean('PADDLE_PRICE_ID'),
});
export const billingOn = () => !!(clean('PADDLE_CLIENT_TOKEN') && clean('PADDLE_PRICE_ID') && clean('PADDLE_WEBHOOK_SECRET'));

const OPEN = ['trialing', 'active', 'past_due'];

export async function hasAccess(uid: string): Promise<boolean> {
  if (!billingOn()) return true;
  const r = await db().from('users').select('email,sub_status').eq('id', uid).maybeSingle();
  // billing columns not added yet (supabase/billing.sql not run): don't lock anyone out
  if (r.error) { console.error('billing check', r.error.message); return true; }
  const u = r.data;
  if (!u) return false;
  const free = clean('FREE_EMAILS').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
  if (free.includes(String(u.email).toLowerCase())) return true;
  if (OPEN.includes(u.sub_status)) return true;
  return (await musicAccess(uid)).allowed; // the site owner
}

/** Paddle-Signature: "ts=1671552777;h1=<hex>", h1 = HMAC-SHA256(secret, ts + ":" + raw body). */
export function validSignature(raw: string, header: string | null): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(';').map((p) => p.split('=') as [string, string]));
  const ts = parts.ts, h1 = parts.h1;
  if (!ts || !h1) return false;
  if (Math.abs(Date.now() / 1000 - +ts) > 3600) return false; // old replays
  const want = createHmac('sha256', clean('PADDLE_WEBHOOK_SECRET')).update(`${ts}:${raw}`).digest('hex');
  const a = Buffer.from(want), b = Buffer.from(h1);
  return a.length === b.length && timingSafeEqual(a, b);
}

import { createHmac, timingSafeEqual } from 'node:crypto';
import { db } from '@/lib/db';
import { musicAccess } from '@/lib/music';

/**
 * Subscriptions run on Lemon Squeezy: a card at checkout, 14 days free, then $12 a month.
 * Until both settings below are in Vercel, payment is off and everyone gets in (so the site keeps working).
 *   LEMONSQUEEZY_CHECKOUT_URL     the product's "Share" link, like https://yourstore.lemonsqueezy.com/buy/xxxx
 *   LEMONSQUEEZY_WEBHOOK_SECRET   the signing secret of the webhook pointing to /api/billing/webhook
 * FREE_EMAILS (optional, comma-separated) get in without paying, like the owner's partner.
 */
const clean = (n: string) => (process.env[n] || '').trim().replace(/^["']|["']$/g, '').trim();
export const billingOn = () => !!(clean('LEMONSQUEEZY_CHECKOUT_URL') && clean('LEMONSQUEEZY_WEBHOOK_SECRET'));

const OPEN = ['on_trial', 'active', 'past_due'];

export async function hasAccess(uid: string): Promise<boolean> {
  if (!billingOn()) return true;
  const r = await db().from('users').select('email,sub_status,sub_renews').eq('id', uid).maybeSingle();
  // billing columns not added yet (supabase/billing.sql not run): don't lock anyone out
  if (r.error) { console.error('billing check', r.error.message); return true; }
  const u = r.data;
  if (!u) return false;
  const free = clean('FREE_EMAILS').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
  if (free.includes(String(u.email).toLowerCase())) return true;
  if (OPEN.includes(u.sub_status)) return true;
  // cancelled: still open until the paid period ends
  if (u.sub_status === 'cancelled' && u.sub_renews && Date.parse(u.sub_renews) > Date.now()) return true;
  return (await musicAccess(uid)).allowed; // the site owner
}

export function checkoutUrl(uid: string, email: string): string {
  const u = new URL(clean('LEMONSQUEEZY_CHECKOUT_URL'));
  u.searchParams.set('checkout[custom][user_id]', uid);
  u.searchParams.set('checkout[email]', email);
  return u.toString();
}

export function validSignature(raw: string, sig: string | null): boolean {
  if (!sig) return false;
  const want = createHmac('sha256', clean('LEMONSQUEEZY_WEBHOOK_SECRET')).update(raw).digest('hex');
  const a = Buffer.from(want), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

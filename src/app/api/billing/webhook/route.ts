import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { validSignature } from '@/lib/billing';

/** Paddle tells us when a subscription starts, renews, fails or ends (subscription.* events). */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get('paddle-signature'))) return NextResponse.json({ error: 'Bad signature' }, { status: 401 });
  const ev = JSON.parse(raw);
  const type: string = ev?.event_type || '';
  if (!type.startsWith('subscription.')) return NextResponse.json({ ok: true });
  const d = ev.data || {};
  const uid = d.custom_data?.user_id;
  if (!uid) return NextResponse.json({ ok: true, note: 'no user_id' });
  const r = await db().from('users').update({
    sub_id: String(d.id || ''),
    sub_status: String(d.status || ''),
    sub_renews: d.next_billed_at || d.current_billing_period?.ends_at || null,
    sub_portal: d.management_urls?.cancel || null,
    sub_card: d.management_urls?.update_payment_method || null,
  }).eq('id', uid);
  if (r.error) return NextResponse.json({ error: r.error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

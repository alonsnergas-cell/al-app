import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { validSignature } from '@/lib/billing';

/** Lemon Squeezy tells us when a subscription starts, renews, fails or ends. */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get('x-signature'))) return NextResponse.json({ error: 'Bad signature' }, { status: 401 });
  const ev = JSON.parse(raw);
  const name: string = ev?.meta?.event_name || '';
  if (!name.startsWith('subscription_')) return NextResponse.json({ ok: true });
  const a = ev.data?.attributes || {};
  const row = {
    sub_id: String(ev.data?.id || ''),
    sub_status: String(a.status || ''),
    sub_renews: a.ends_at || a.renews_at || a.trial_ends_at || null,
    sub_portal: a.urls?.customer_portal || null,
  };
  const uid = ev.meta?.custom_data?.user_id;
  const q = db().from('users').update(row);
  const r = uid ? await q.eq('id', uid) : await q.eq('email', String(a.user_email || '').toLowerCase());
  if (r.error) return NextResponse.json({ error: r.error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

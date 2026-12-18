import { NextResponse, type NextRequest } from 'next/server';
import { currentUserId } from '@/lib/session';
import { db } from '@/lib/db';
import { pushToUser, validSub, vapidKeys } from '@/lib/push';

export const dynamic = 'force-dynamic';

/** The public key a device needs to subscribe to sale alerts. */
export async function GET() {
  return NextResponse.json({ publicKey: vapidKeys().publicKey });
}

/**
 * { action: 'subscribe', sub }   saves this device for sale alerts
 * { action: 'unsubscribe', endpoint }
 * { action: 'test' }            sends a test alert to all of the seller's devices
 */
export async function POST(req: NextRequest) {
  const uid = await currentUserId();
  if (!uid) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { action?: string; sub?: unknown; endpoint?: string };
  const D = db();
  if (body.action === 'subscribe') {
    if (!validSub(body.sub)) return NextResponse.json({ error: 'Bad subscription' }, { status: 400 });
    const s = body.sub;
    const r = await D.from('push_subs').upsert({
      endpoint: s.endpoint, user_id: uid, p256dh: s.keys.p256dh, auth: s.keys.auth,
      ua: (req.headers.get('user-agent') || '').slice(0, 200),
    });
    if (r.error) return NextResponse.json({ error: r.error.message.includes('push_subs') ? 'Alerts are not set up on the server yet (supabase/push.sql).' : r.error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }
  if (body.action === 'unsubscribe') {
    if (typeof body.endpoint === 'string') await D.from('push_subs').delete().eq('user_id', uid).eq('endpoint', body.endpoint);
    return NextResponse.json({ ok: true });
  }
  if (body.action === 'test') {
    const sent = await pushToUser(uid, { title: 'A&L alerts are on', body: 'You will get a ping like this for new sales, buyer messages, cases and money coming in.', url: '/app', tag: 'test' });
    return NextResponse.json({ ok: sent > 0, sent });
  }
  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}

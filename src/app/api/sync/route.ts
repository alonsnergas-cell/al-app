import { NextResponse } from 'next/server';
import { currentUserId } from '@/lib/session';
import { hasAccess } from '@/lib/billing';
import { syncUser } from '@/lib/sync';
import { db } from '@/lib/db';

export const maxDuration = 60;

/** First import: the welcome screen calls this until every email is read. */
export async function POST() {
  const uid = await currentUserId();
  if (!uid) return NextResponse.json({ error: 'Signed out' }, { status: 401 });
  if (!(await hasAccess(uid))) return NextResponse.json({ error: 'Your plan has ended. Open the site to continue.' }, { status: 402 });
  const r = await syncUser(uid, 45);
  const c = await db().from('orders').select('order_id', { count: 'exact', head: true }).eq('user_id', uid);
  return NextResponse.json({ more: r.more, orders: c.count ?? 0 });
}

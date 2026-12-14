import { NextResponse, type NextRequest } from 'next/server';
import { db, ok } from '@/lib/db';
import { syncAccount, type Account } from '@/lib/sync';
import { timingSafeEqual } from 'node:crypto';
import { env } from '@/lib/env';

function allowed(header: string | null) {
  const a = Buffer.from(header || ''), b = Buffer.from(`Bearer ${env.cronSecret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const maxDuration = 60;

/**
 * Called every few minutes by the scheduler (see SETUP.md). Syncs the accounts that waited longest,
 * as many as fit in about 50 seconds.
 */
export async function GET(req: NextRequest) {
  if (!allowed(req.headers.get('authorization'))) return NextResponse.json({ error: 'Not allowed' }, { status: 401 });
  const deadline = Date.now() + 50_000;
  const accs = ok(await db().from('gmail_accounts').select('id,user_id,email,refresh_token_enc,home_store,import_done')
    .neq('last_error', 'reconnect').order('last_sync', { ascending: true, nullsFirst: true }).limit(50)) as Account[];
  let synced = 0, added = 0;
  for (const a of accs) {
    if (Date.now() > deadline - 5000) break;
    try {
      const r = await syncAccount(a, Math.min(deadline, Date.now() + 20_000), !!a.import_done);
      added += r.added;
      synced++;
    } catch (e) {
      console.error('cron sync', a.id, (e as Error).message);
      await db().from('gmail_accounts').update({ last_sync: new Date().toISOString(), last_error: String((e as Error).message).slice(0, 200) }).eq('id', a.id);
    }
  }
  return NextResponse.json({ synced, added });
}

import { NextResponse, type NextRequest } from 'next/server';
import { currentUserId, SESSION_COOKIE } from '@/lib/session';
import { db, ok } from '@/lib/db';
import { decrypt } from '@/lib/crypto';
import { revoke } from '@/lib/google';
import { env } from '@/lib/env';
import { removeSheet } from '@/lib/sheet';

/**
 * Settings page forms:
 *  action=disconnect&id=... removes one Gmail account and everything read from it.
 *  action=store&id=...&name=... sets the shop name of a Gmail (for shops with no sale yet).
 *  action=sheet removes the numbers received from the profit sheet.
 *  action=delete removes the seller's whole account and all data (Google requires this to be possible).
 */
export async function POST(req: NextRequest) {
  const uid = await currentUserId();
  if (!uid) return NextResponse.redirect(`${env.appUrl}/`, 303);
  const f = await req.formData();
  const action = String(f.get('action') || '');
  const D = db();
  if (action === 'disconnect') {
    const acc = (await D.from('gmail_accounts').select('id,refresh_token_enc').eq('user_id', uid).eq('id', String(f.get('id'))).maybeSingle()).data;
    if (acc) {
      await revoke(decrypt(acc.refresh_token_enc));
      ok(await D.from('gmail_accounts').delete().eq('id', acc.id)); // orders, inbox... of this account go with it
    }
    return NextResponse.redirect(`${env.appUrl}/settings?removed=1`, 303);
  }
  if (action === 'partners') {
    const n = Math.min(10, Math.max(1, parseInt(String(f.get('partners') || '1'), 10) || 1));
    const pct = n === 1 ? 100 : Math.min(99, Math.max(1, parseInt(String(f.get('share') || ''), 10) || Math.round(100 / n)));
    ok(await D.from('users').update({ partners: n, share_pct: pct }).eq('id', uid));
    return NextResponse.redirect(`${env.appUrl}${f.get('back') === 'settings' ? '/settings?saved=1' : '/app'}`, 303);
  }
  if (action === 'sheet') {
    await removeSheet(uid);
    return NextResponse.redirect(`${env.appUrl}/settings?sheet=0`, 303);
  }
  if (action === 'store') {
    const name = String(f.get('name') || '').replace(/[<>"]/g, '').trim().slice(0, 60);
    ok(await D.from('gmail_accounts').update({ home_store: name }).eq('user_id', uid).eq('id', String(f.get('id'))));
    if (name) await D.from('orders').update({ store: name }).eq('user_id', uid).eq('account_id', String(f.get('id'))).eq('store', 'Unknown');
    return NextResponse.redirect(`${env.appUrl}/settings?named=1`, 303);
  }
  if (action === 'delete' && f.get('confirm') === 'DELETE') {
    const accs = ok(await D.from('gmail_accounts').select('refresh_token_enc').eq('user_id', uid)) as { refresh_token_enc: string }[];
    for (const a of accs) await revoke(decrypt(a.refresh_token_enc));
    ok(await D.from('users').delete().eq('id', uid));
    const res = NextResponse.redirect(`${env.appUrl}/?deleted=1`, 303);
    res.cookies.delete(SESSION_COOKIE);
    return res;
  }
  return NextResponse.redirect(`${env.appUrl}/settings`, 303);
}

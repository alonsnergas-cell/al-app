import { NextResponse, type NextRequest } from 'next/server';
import { exchangeCode, userInfo, GMAIL_SCOPE, revoke } from '@/lib/google';
import { encrypt } from '@/lib/crypto';
import { db, ok } from '@/lib/db';
import { currentUserId, makeSession, sessionCookie } from '@/lib/session';
import { env } from '@/lib/env';

/** Google sends the seller back here after they approve. */
export async function GET(req: NextRequest) {
  try {
    return await callback(req);
  } catch (e) {
    // Show the reason on the home page instead of a blank 500, so setup problems can be fixed.
    // Messages come from Google or the database and hold no secrets.
    console.error('auth callback', e);
    const why = String((e as Error)?.message || e).replace(/\s+/g, ' ').slice(0, 160);
    return NextResponse.redirect(new URL(`/?error=server&why=${encodeURIComponent(why)}`, req.url));
  }
}

async function callback(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const back = (path: string) => NextResponse.redirect(`${env.appUrl}${path}`);
  const [state, mode] = (req.cookies.get('al_st')?.value || '').split('.');
  if (!state || state !== p.get('state')) return back('/?error=expired');
  if (p.get('error')) return back('/?error=cancelled');

  const t = await exchangeCode(p.get('code') || '');
  if (!(t.scope || '').includes(GMAIL_SCOPE)) {
    // The seller unticked the Gmail box on Google's screen: nothing to read without it.
    await revoke(t.access_token);
    return back('/?error=gmail');
  }
  const who = await userInfo(t.access_token);
  if (!who.email) return back('/?error=email');
  if (!t.refresh_token) return back('/?error=refresh');

  const D = db();
  let userId = mode === 'add' ? await currentUserId() : null;
  if (!userId) {
    // Sign in: the person who owns this Gmail account, or a new person.
    userId = await ownerOf(who.email);
    if (!userId) userId = (ok(await D.from('users').insert({ email: who.email, name: who.name }).select('id').single()) as { id: string }).id;
  }
  ok(await D.from('gmail_accounts').upsert(
    { user_id: userId, email: who.email, refresh_token_enc: encrypt(t.refresh_token), last_error: '' },
    { onConflict: 'user_id,email' },
  ));

  const res = back(mode === 'add' ? '/settings?added=1' : '/app');
  res.cookies.set(sessionCookie.name, await makeSession(userId!), sessionCookie.options);
  res.cookies.delete('al_st');
  return res;
}

/**
 * Which A&L account a Gmail signs in to. A Gmail can be linked to more than one account (say it was
 * connected as an extra store on one account and also signed in on its own once). Then the account
 * with the most connected Gmails wins, the oldest on a tie, so every device lands on the same full account.
 */
async function ownerOf(email: string): Promise<string | null> {
  const D = db();
  const [links, own] = await Promise.all([
    D.from('gmail_accounts').select('user_id').eq('email', email),
    D.from('users').select('id').eq('email', email),
  ]);
  const ids = [...new Set([...(links.data || []).map((r) => r.user_id as string), ...(own.data || []).map((r) => r.id as string)])];
  if (ids.length <= 1) return ids[0] || null;
  const [accs, users] = await Promise.all([
    D.from('gmail_accounts').select('user_id').in('user_id', ids),
    D.from('users').select('id,created_at').in('id', ids),
  ]);
  const n: Record<string, number> = {};
  (accs.data || []).forEach((r) => { n[r.user_id] = (n[r.user_id] || 0) + 1; });
  const made: Record<string, number> = {};
  (users.data || []).forEach((r) => { made[r.id] = Date.parse(r.created_at); });
  return ids.sort((a, b) => (n[b] || 0) - (n[a] || 0) || (made[a] || 0) - (made[b] || 0))[0];
}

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
    const acc = (await D.from('gmail_accounts').select('user_id').eq('email', who.email).limit(1).maybeSingle()).data;
    userId = acc?.user_id || (await D.from('users').select('id').eq('email', who.email).maybeSingle()).data?.id || null;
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

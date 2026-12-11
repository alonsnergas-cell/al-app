import { NextResponse, type NextRequest } from 'next/server';
import { authUrl } from '@/lib/google';
import { randomId } from '@/lib/crypto';
import { env } from '@/lib/env';

/** "Sign in with Google" and "Connect another Gmail" both start here. */
export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get('mode') === 'add' ? 'add' : 'login';
  // The sign-in check cookie must be set on the same address Google returns to (APP_URL),
  // so a click from another Vercel address (preview, deployment link) first moves to it.
  const home = new URL(env.appUrl);
  if (req.headers.get('host') !== home.host) return NextResponse.redirect(`${env.appUrl}/api/auth/google?mode=${mode}`);
  const state = randomId();
  const res = NextResponse.redirect(authUrl(state));
  res.cookies.set('al_st', `${state}.${mode}`, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 600 });
  return res;
}

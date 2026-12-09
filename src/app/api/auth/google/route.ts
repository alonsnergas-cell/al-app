import { NextResponse, type NextRequest } from 'next/server';
import { authUrl } from '@/lib/google';
import { randomId } from '@/lib/crypto';

/** "Sign in with Google" and "Connect another Gmail" both start here. */
export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get('mode') === 'add' ? 'add' : 'login';
  const state = randomId();
  const res = NextResponse.redirect(authUrl(state));
  res.cookies.set('al_st', `${state}.${mode}`, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 600 });
  return res;
}

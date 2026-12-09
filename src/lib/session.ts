import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { env } from './env';

export const SESSION_COOKIE = 'al_s';
const DAYS = 30;

function secret() { return new TextEncoder().encode(env.sessionSecret); }

export async function makeSession(userId: string): Promise<string> {
  return new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${DAYS}d`)
    .sign(secret());
}

export const sessionCookie = {
  name: SESSION_COOKIE,
  options: { httpOnly: true, secure: true, sameSite: 'lax' as const, path: '/', maxAge: DAYS * 86400 },
};

/** The signed-in user's id, or null. */
export async function currentUserId(): Promise<string | null> {
  const tok = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!tok) return null;
  try {
    const { payload } = await jwtVerify(tok, secret());
    return typeof payload.uid === 'string' ? payload.uid : null;
  } catch {
    return null;
  }
}

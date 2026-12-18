import { NextResponse, type NextRequest } from 'next/server';

/**
 * Runs in front of every request:
 * 1. Once the site has its own address (APP_URL, like https://alhq.app), visitors of the old
 *    al-app-phi.vercel.app address are sent there. Webhooks and the scheduler keep working on both.
 * 2. Requests that change something (POST and so on) to /api must come from the site's own pages,
 *    so another website can't make a signed-in seller's browser act for them (CSRF).
 * 3. Rate limit per visitor (IP address) on /api, so nobody can hammer sign-in, sync or setup checks.
 *    Kept in the memory of each server copy: a strong brake on one attacker, not a global count.
 */
const OLD = 'al-app-phi.vercel.app';

// Paddle and the scheduler call these from their own servers, with their own secret check.
const MACHINE = (p: string) => p.startsWith('/api/billing/') || p.startsWith('/api/cron');

// Requests per minute per IP address.
const LIMITS: [RegExp, number][] = [
  [/^\/api\/auth\//, 20],
  [/^\/api\/diag/, 10],
  [/^\/api\/media\//, 300],
  [/^\/api\//, 120],
];
const hits = new Map<string, { n: number; until: number }>();

function limited(ip: string, path: string): boolean {
  const rule = LIMITS.find(([re]) => re.test(path));
  if (!rule) return false;
  const now = Date.now(), key = `${rule[0].source}|${ip}`;
  const h = hits.get(key);
  if (!h || h.until < now) {
    if (hits.size > 20000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
    hits.set(key, { n: 1, until: now + 60_000 });
    return false;
  }
  h.n++;
  return h.n > rule[1];
}

function sameSite(req: NextRequest, host: string): boolean {
  const origin = req.headers.get('origin');
  if (origin) {
    try { return new URL(origin).host === host; } catch { return false; }
  }
  const site = req.headers.get('sec-fetch-site');
  return !site || site === 'same-origin' || site === 'none';
}

export function proxy(req: NextRequest) {
  const app = (process.env.APP_URL || '').trim().replace(/\/$/, '');
  const host = req.headers.get('host') || '';
  const p = req.nextUrl.pathname;
  if (host === OLD && app && !app.includes(OLD) && !MACHINE(p)) return NextResponse.redirect(`${app}${p}${req.nextUrl.search}`, 308);

  if (p.startsWith('/api/') && !MACHINE(p)) {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !sameSite(req, host)) {
      return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
    }
    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';
    if (limited(ip, p)) {
      return NextResponse.json({ error: 'Too many requests. Wait a minute and try again.' }, { status: 429, headers: { 'Retry-After': '60' } });
    }
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image).*)'] };

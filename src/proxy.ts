import { NextResponse, type NextRequest } from 'next/server';

/**
 * Once the site has its own address (APP_URL, like https://alhq.app), visitors of the old
 * al-app-phi.vercel.app address are sent there. Webhooks and the scheduler keep working on both.
 */
const OLD = 'al-app-phi.vercel.app';

export function proxy(req: NextRequest) {
  const app = (process.env.APP_URL || '').trim().replace(/\/$/, '');
  const host = req.headers.get('host') || '';
  if (host !== OLD || !app || app.includes(OLD)) return NextResponse.next();
  const p = req.nextUrl.pathname;
  if (p.startsWith('/api/billing/') || p.startsWith('/api/cron')) return NextResponse.next();
  return NextResponse.redirect(`${app}${p}${req.nextUrl.search}`, 308);
}

export const config = { matcher: ['/((?!_next/static|_next/image).*)'] };

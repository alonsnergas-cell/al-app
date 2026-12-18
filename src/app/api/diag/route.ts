import { stat } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { currentUserId } from '@/lib/session';
import { musicAccess } from '@/lib/music';
import { billingOn, paddle } from '@/lib/billing';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * Setup check: open /api/diag in the browser. Shows whether each setting looks right and
 * asks Google and Supabase whether they accept them. Never shows a secret, only its shape.
 */
export async function GET() {
  const raw = (n: string) => process.env[n] || '';
  const clean = (n: string) => raw(n).trim().replace(/^["']|["']$/g, '').trim();
  const shape = (n: string) => {
    const r = raw(n), c = clean(n);
    return { set: !!c, length: c.length, hadSpacesOrQuotes: r !== c, start: c.slice(0, 7) };
  };
  const id = clean('GOOGLE_CLIENT_ID'), secret = clean('GOOGLE_CLIENT_SECRET'), app = clean('APP_URL').replace(/\/$/, '');
  const out: Record<string, unknown> = {
    APP_URL: app || '(missing)',
    redirect_uri_to_register_in_google: `${app}/api/auth/callback`,
    GOOGLE_CLIENT_ID: id || '(missing)', // public: it appears in every Google sign-in link
    GOOGLE_CLIENT_ID_looks_right: /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(id),
    GOOGLE_CLIENT_SECRET: { ...shape('GOOGLE_CLIENT_SECRET'), start: secret.slice(0, 7), looks_right: /^GOCSPX-/.test(secret) },
    SUPABASE_URL: clean('SUPABASE_URL') || '(missing)',
    SUPABASE_SERVICE_ROLE_KEY: { ...shape('SUPABASE_SERVICE_ROLE_KEY'), start: undefined },
    SESSION_SECRET: { set: !!clean('SESSION_SECRET') },
    ENCRYPTION_KEY: { set: !!clean('ENCRYPTION_KEY') },
    CRON_SECRET: { set: !!clean('CRON_SECRET') },
  };

  // Google: a made-up code. "invalid_grant" = Google accepted the ID and secret. "invalid_client" = they don't match.
  try {
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: id, client_secret: secret, code: 'diag-test', grant_type: 'authorization_code', redirect_uri: `${app}/api/auth/callback` }),
    });
    const j = await r.json();
    out.google_test = j.error === 'invalid_grant' ? 'OK: Google accepts this Client ID + secret' : `PROBLEM: ${j.error} ${j.error_description || ''}`.trim();
  } catch (e) { out.google_test = `PROBLEM: ${(e as Error).message}`; }

  // Supabase: can the server read the users table?
  try {
    const u = clean('SUPABASE_URL').replace(/\/$/, ''), k = clean('SUPABASE_SERVICE_ROLE_KEY');
    const r = await fetch(`${u}/rest/v1/users?select=id&limit=1`, { headers: { apikey: k, Authorization: `Bearer ${k}` } });
    out.supabase_test = r.ok ? 'OK: database reachable, tables exist' : `PROBLEM: ${r.status} ${(await r.text()).slice(0, 160)}`;
  } catch (e) { out.supabase_test = `PROBLEM: ${(e as Error).message}`; }

  // Month-movie music: is this signed-in account allowed, and are the song files on the server?
  try {
    const f = await stat(path.join(process.cwd(), 'private-media', 'AL_soundtrack_money.mp3'));
    out.music_files = `OK: songs on server (${Math.round(f.size / 1024)} KB)`;
  } catch { out.music_files = 'PROBLEM: song files missing on server'; }
  try {
    const uid = await currentUserId();
    if (!uid) out.music_for_you = 'not signed in (open /app first, then this page)';
    else {
      const m = await musicAccess(uid);
      out.music_for_you = { signed_in_as: m.email, allowed: m.allowed, why: m.why };
      const b = (await db().from('users').select('*').eq('id', uid).maybeSingle()).data || {};
      out.payments = { on: billingOn(), paddle_env: paddle().env, price_looks_right: /^pri_/.test(paddle().price), token_looks_right: /^(test|live)_/.test(paddle().token), your_status: b.sub_status || '(none yet)', partners: b.partners ?? '(not asked yet)' };
      // Which Gmails this account has, and whether any of them is also linked to another A&L account.
      const mine = (await db().from('gmail_accounts').select('email,import_done,last_error').eq('user_id', uid)).data || [];
      out.your_gmails = await Promise.all(mine.map(async (g) => {
        const other = await db().from('gmail_accounts').select('user_id', { count: 'exact', head: true }).eq('email', g.email).neq('user_id', uid);
        const own = await db().from('users').select('id', { count: 'exact', head: true }).eq('email', g.email).neq('id', uid);
        return { gmail: g.email, imported: g.import_done, error: g.last_error || '', also_in_other_accounts: (other.count || 0) + (own.count || 0) };
      }));
    }
  } catch (e) { out.music_for_you = `PROBLEM: ${(e as Error).message}`; }

  // Setting details (lengths, addresses, accounts) only for the site owner. Everyone else sees OK / PROBLEM lines.
  let owner = false;
  try { const uid = await currentUserId(); owner = !!uid && (await musicAccess(uid)).allowed; } catch { /* not the owner */ }
  if (!owner) {
    const missing = ['APP_URL', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'SESSION_SECRET', 'ENCRYPTION_KEY', 'CRON_SECRET'].filter((n) => !clean(n));
    return NextResponse.json({
      settings: missing.length ? `PROBLEM: missing ${missing.join(', ')}` : 'OK: all settings present',
      google_test: out.google_test, supabase_test: out.supabase_test, music_files: out.music_files,
      details: 'Sign in with the owner account to see more.',
    }, { headers: { 'Cache-Control': 'no-store' } });
  }
  return NextResponse.json(out, { headers: { 'Cache-Control': 'no-store' } });
}

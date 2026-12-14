import { env } from './env';

/** Read-only Gmail access, plus the user's email address for sign-in. */
export const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
const SCOPES = ['openid', 'email', 'profile', GMAIL_SCOPE];

export function redirectUri() { return `${env.appUrl}/api/auth/callback`; }

export function authUrl(state: string, loginHint?: string): string {
  const p = new URLSearchParams({
    client_id: env.googleId,
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: SCOPES.join(' '),
    access_type: 'offline', // gives a refresh token, so sync runs while the seller is away
    prompt: 'consent select_account',
    include_granted_scopes: 'true',
    state,
  });
  if (loginHint) p.set('login_hint', loginHint);
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

type TokenReply = { access_token: string; refresh_token?: string; scope?: string; expires_in: number };

async function tokenCall(body: Record<string, string>): Promise<TokenReply> {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.googleId, client_secret: env.googleSecret, ...body }),
  });
  const j = await r.json();
  if (!r.ok) {
    const e = new Error(`Google token error: ${j.error || r.status}`) as Error & { code?: string };
    e.code = j.error;
    throw e;
  }
  return j as TokenReply;
}

export function exchangeCode(code: string) {
  return tokenCall({ code, grant_type: 'authorization_code', redirect_uri: redirectUri() });
}

/** Access tokens last an hour, so one is made per sync and kept in memory only. */
const cache = new Map<string, { tok: string; until: number }>();
export async function accessToken(refreshToken: string): Promise<string> {
  const hit = cache.get(refreshToken);
  if (hit && hit.until > Date.now()) return hit.tok;
  const t = await tokenCall({ refresh_token: refreshToken, grant_type: 'refresh_token' });
  cache.set(refreshToken, { tok: t.access_token, until: Date.now() + (t.expires_in - 120) * 1000 });
  return t.access_token;
}

export async function userInfo(accessTok: string): Promise<{ email: string; name: string }> {
  const r = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${accessTok}` } });
  if (!r.ok) throw new Error('Could not read the Google account');
  const j = await r.json();
  return { email: String(j.email || '').toLowerCase(), name: String(j.name || '') };
}

export async function revoke(token: string) {
  try {
    await fetch('https://oauth2.googleapis.com/revoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token }),
    });
  } catch { /* already gone */ }
}

// ---------- Gmail ----------

const API = 'https://gmail.googleapis.com/gmail/v1/users/me';

async function gmail(tok: string, path: string) {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${tok}` } });
    if (r.ok) return r.json();
    if ((r.status === 429 || r.status >= 500) && attempt < 3) {
      await new Promise((res) => setTimeout(res, 800 * (attempt + 1)));
      continue;
    }
    throw new Error(`Gmail ${r.status}: ${(await r.text()).slice(0, 200)}`);
  }
}

/** Ids of messages matching a Gmail search, newest first, up to max. */
export async function listIds(tok: string, q: string, max: number): Promise<{ id: string; threadId: string }[]> {
  const out: { id: string; threadId: string }[] = [];
  let page = '';
  while (out.length < max) {
    const p = new URLSearchParams({ q, maxResults: String(Math.min(500, max - out.length)) });
    if (page) p.set('pageToken', page);
    const j = await gmail(tok, `/messages?${p}`);
    out.push(...(j.messages || []));
    page = j.nextPageToken;
    if (!page) break;
  }
  return out;
}

export type Mail = {
  id: string;
  threadId: string;
  date: Date;
  subject: string;
  to: string;
  messageId: string;
  /** The From header and Gmail's sender check (Authentication-Results), to tell real Etsy emails from fakes. */
  from: string;
  auth: string;
  html: string;
  plain: string;
};

type Part = { mimeType?: string; body?: { data?: string }; parts?: Part[]; headers?: { name: string; value: string }[] };

function decode(data?: string) {
  return data ? Buffer.from(data, 'base64url').toString('utf8') : '';
}

function walk(p: Part, out: { html: string; plain: string }) {
  if (p.mimeType === 'text/html' && !out.html) out.html = decode(p.body?.data);
  else if (p.mimeType === 'text/plain' && !out.plain) out.plain = decode(p.body?.data);
  (p.parts || []).forEach((x) => walk(x, out));
}

export async function getMail(tok: string, id: string): Promise<Mail> {
  const j = await gmail(tok, `/messages/${id}?format=full`);
  const h = (n: string) => (j.payload?.headers || []).find((x: { name: string }) => x.name.toLowerCase() === n)?.value || '';
  const body = { html: '', plain: '' };
  walk(j.payload || {}, body);
  return {
    id: j.id,
    threadId: j.threadId,
    date: new Date(+j.internalDate),
    subject: h('subject'),
    to: h('to'),
    messageId: h('message-id').replace(/[<>]/g, ''),
    from: h('from'),
    auth: h('authentication-results'),
    html: body.html,
    plain: body.plain,
  };
}

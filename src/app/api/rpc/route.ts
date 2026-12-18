import { NextResponse, type NextRequest } from 'next/server';
import { currentUserId } from '@/lib/session';
import { hasAccess } from '@/lib/billing';
import { getData } from '@/lib/data';
import { freshen, syncUser } from '@/lib/sync';
import { db, ok } from '@/lib/db';
import { getListings, optimizeListing, saveListings, setGeminiKey } from '@/lib/listings';

export const maxDuration = 60;

/**
 * The dashboard page was written for Google Apps Script (google.script.run.fn(key, ...args)).
 * The page's shim sends those calls here as {fn, args}. The first argument (the old access key)
 * is ignored: the signed-in seller is taken from the session cookie.
 */
/** Cost per country, as { country: number }: only numbers, at most 300 countries. */
function costByCountry(ov: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!ov || typeof ov !== 'object' || Array.isArray(ov)) return out;
  for (const [k, v] of Object.entries(ov as Record<string, unknown>).slice(0, 300)) {
    const n = +(v as number);
    if (isFinite(n)) out[String(k).replace(/[<>]/g, '').slice(0, 60)] = n;
  }
  return out;
}

const FNS: Record<string, (uid: string, args: unknown[]) => Promise<unknown>> = {
  getData: async (uid) => { try { await freshen(uid); } catch (e) { console.error('freshen', e); } return getData(uid); },
  syncNow: async (uid) => (await syncUser(uid, 50)).added,
  setGoal: async (uid, [, v]) => {
    ok(await db().from('users').update({ goal: Math.max(0, Math.round(+(v as number) || 0)) }).eq('id', uid));
    return true;
  },
  markInbox: async (uid, [, id, done]) => {
    ok(await db().from('inbox').update({ done: !!done }).eq('user_id', uid).eq('item_key', String(id)));
    return true;
  },
  setCost: async (uid, [, k, name, us, ov]) => {
    if (String(k).startsWith('__al:')) throw new Error('Not allowed'); // those rows hold listings and the Gemini key
    ok(await db().from('costs').upsert({
      user_id: uid, k: String(k).slice(0, 200), name: String(name || '').replace(/[<>]/g, '').slice(0, 200),
      us: us === '' || us == null || !isFinite(+(us as number)) ? null : +(us as number), ov: costByCountry(ov), updated: new Date().toISOString(),
    }));
    return true;
  },
  imgData: async (_uid, [, url]) => {
    // Product photos for the share images. Only Etsy's own image server.
    const u = String(url || '');
    if (!/^https:\/\/i\.etsystatic\.com\//.test(u)) throw new Error('Not allowed');
    const r = await fetch(u);
    if (!r.ok) throw new Error('Image not found');
    return { data: Buffer.from(await r.arrayBuffer()).toString('base64'), type: r.headers.get('content-type') || 'image/jpeg' };
  },
  // Listing optimizer (Profit page)
  getListings: (uid) => getListings(uid),
  saveListings,
  setGeminiKey,
  optimizeListing,
  // Personal features of the original A&L dashboard, not part of the product yet.
  getSong: async () => null,
  movieBills: async () => null,
  getDreams: async () => [],
  dreamImg: async () => null,
};

export async function POST(req: NextRequest) {
  const uid = await currentUserId();
  if (!uid) return NextResponse.json({ error: 'Signed out. Refresh the page.' }, { status: 401 });
  if (!(await hasAccess(uid))) return NextResponse.json({ error: 'Your plan has ended. Open the site to continue.' }, { status: 402 });
  let body: { fn?: string; args?: unknown[] };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }
  const fn = FNS[String(body.fn)];
  if (!fn) return NextResponse.json({ error: 'Unknown' }, { status: 404 });
  try {
    return NextResponse.json({ result: await fn(uid, Array.isArray(body.args) ? body.args : []) });
  } catch (e) {
    console.error('rpc', body.fn, e);
    return NextResponse.json({ error: (e as Error).message || 'Error' }, { status: 500 });
  }
}

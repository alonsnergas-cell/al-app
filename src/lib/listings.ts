import { db, ok } from './db';
import { decrypt, encrypt } from './crypto';

/**
 * Listing optimizer (Profit page).
 * - The seller drops the CSV Etsy gives them (Shop Manager > Settings > Options > Download Data).
 *   The page parses it and saves the rows here, one entry per store.
 * - "Rewrite with AI" uses the seller's own free Gemini key (aistudio.google.com/apikey), stored encrypted.
 * Both live in the "costs" table under keys starting with "__al:" (no extra table to set up);
 * getData() leaves those rows out of the supplier costs.
 */
const LS = '__al:ls:';
const GK = '__al:gemini';

type Listing = { n: string; desc: string; price: number; tags: string[]; i: string };
type Row = { k: string; name: string; ov: unknown; updated: string };

export async function getListings(uid: string) {
  const r = ok(await db().from('costs').select('k,name,ov,updated').eq('user_id', uid).like('k', '__al:%')) as Row[];
  const stores: Record<string, { at: number; rows: Listing[] }> = {};
  let ai = false;
  r.forEach((x) => {
    if (x.k === GK) ai = !!x.name;
    else if (x.k.startsWith(LS)) stores[x.k.slice(LS.length)] = { at: Date.parse(x.updated) || 0, rows: Array.isArray(x.ov) ? (x.ov as Listing[]) : [] };
  });
  return { stores, ai };
}

export async function saveListings(uid: string, [, store, rows]: unknown[]) {
  const st = String(store || '').replace(/[<>]/g, '').trim().slice(0, 60);
  if (!st) throw new Error('Pick the store first');
  if (!Array.isArray(rows) || !rows.length) throw new Error('No listings in this file');
  if (rows.length > 3000) throw new Error('Too many listings');
  const clean: Listing[] = rows.map((l: Record<string, unknown>) => ({
    n: String(l?.n || '').replace(/[<>]/g, '').slice(0, 200),
    desc: String(l?.desc || '').replace(/[<>]/g, '').slice(0, 400),
    price: +(l?.price as number) || 0,
    tags: (Array.isArray(l?.tags) ? l.tags : []).slice(0, 13).map((t: unknown) => String(t).replace(/[<>]/g, '').slice(0, 30)),
    i: /^https:\/\/i\.etsystatic\.com\/[^\s"'<>\\`]+$/.test(String(l?.i || '')) ? String(l.i).slice(0, 300) : '',
  })).filter((l) => l.n);
  ok(await db().from('costs').upsert({ user_id: uid, k: LS + st, name: st, us: null, ov: clean, updated: new Date().toISOString() }));
  return getListings(uid);
}

async function geminiKey(uid: string): Promise<{ key: string; model: string } | null> {
  const r = ok(await db().from('costs').select('name,ov').eq('user_id', uid).eq('k', GK).maybeSingle()) as { name: string; ov: { model?: string } } | null;
  if (!r || !r.name) return null;
  return { key: decrypt(r.name), model: String(r.ov?.model || '') };
}

async function saveModel(uid: string, model: string) {
  await db().from('costs').update({ ov: { model } }).eq('user_id', uid).eq('k', GK);
}

async function models(key: string, saved: string): Promise<string[]> {
  let list = ['gemini-flash-latest', 'gemini-2.5-flash'];
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
    if (r.ok) {
      const d = (await r.json()) as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
      const found = (d.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent') && /flash/.test(m.name) && !/image|tts|audio|live|thinking|preview|exp/.test(m.name))
        .map((m) => m.name.replace('models/', '')).sort().reverse();
      list = list.concat(found);
    }
  } catch { /* use the default names */ }
  if (saved) list.unshift(saved);
  return list.filter((m, i) => list.indexOf(m) === i).slice(0, 5);
}

async function gemini(key: string, saved: string, prompt: string, json: boolean): Promise<{ text: string; model: string }> {
  let last = '';
  for (const m of await models(key, saved)) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: json ? { temperature: 0.6, responseMimeType: 'application/json' } : { temperature: 0.6 } }),
    });
    const t = await r.text();
    if (r.ok) {
      const d = JSON.parse(t) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = (d.candidates?.[0]?.content?.parts || []).map((x) => x.text || '').join('');
      if (text) return { text, model: m };
      last = 'Empty answer';
    } else {
      try { last = (JSON.parse(t) as { error: { message: string } }).error.message; } catch { last = 'Error ' + r.status; }
      if ((r.status === 400 && /API key/i.test(last)) || r.status === 403) throw new Error('Google refused the Gemini key: ' + last);
      if (r.status === 429) throw new Error('The free Gemini limit is used up for now. Try again in a minute.');
    }
  }
  throw new Error('Gemini did not answer: ' + last);
}

export async function setGeminiKey(uid: string, [, gk]: unknown[]) {
  const key = String(gk || '').trim();
  if (!/^[A-Za-z0-9_\-]{30,60}$/.test(key)) throw new Error('This does not look like a Gemini key. It starts with "AIza".');
  const { model } = await gemini(key, '', 'Reply with the word OK.', false);
  ok(await db().from('costs').upsert({ user_id: uid, k: GK, name: encrypt(key), us: null, ov: { model }, updated: new Date().toISOString() }));
  return true;
}

const cache = new Map<string, { at: number; v: unknown }>();

export async function optimizeListing(uid: string, [, item]: unknown[]) {
  const it = (item || {}) as { n?: string; tags?: string[]; desc?: string; price?: number };
  const n = String(it.n || '').slice(0, 200);
  if (!n) throw new Error('No title');
  const tags = (Array.isArray(it.tags) ? it.tags : []).slice(0, 13).map((t) => String(t).slice(0, 30));
  const ck = uid + '|' + n + '|' + tags.join(',');
  const hit = cache.get(ck);
  if (hit && Date.now() - hit.at < 6 * 3600e3) return hit.v;
  const k = await geminiKey(uid);
  if (!k) return { needKey: true };
  const prompt = [
    'You are an Etsy SEO expert. Rewrite this Etsy listing so more buyers find it in Etsy search and Google.',
    'Rules:',
    '- title: one readable sentence-like title in English, 60 to 120 characters, the product type in the first 40 characters, then material, style and room or occasion. At most 2 commas. No "|", no repeated words, no CAPS words, no emoji.',
    '- Never use trademarks or designer names (for example Noguchi, Akari, IKEA, Disney).',
    '- Never say handmade, hand made or handcrafted unless the current listing clearly says the seller makes it.',
    '- tags: exactly 13 tags, each 20 characters or less, lowercase, multi-word phrases buyers really type, no duplicates.',
    '- desc: the first 2 sentences of the description (max 300 characters), opening with what the product is, warm and clear.',
    '- why: 1 to 3 short reasons for the biggest changes, plain English.',
    'Answer only JSON: {"title":"...","tags":["..."],"desc":"...","why":["..."]}',
    '',
    'Current title: ' + n,
    'Current tags: ' + (tags.join(', ') || '(unknown)'),
    'Current description start: ' + (String(it.desc || '').slice(0, 400) || '(unknown)'),
    'Price: ' + (it.price ? '$' + it.price : '(unknown)'),
  ].join('\n');
  const { text, model } = await gemini(k.key, k.model, prompt, true);
  if (model !== k.model) await saveModel(uid, model);
  let a: { title?: string; tags?: string[]; desc?: string; why?: string[] };
  try { a = JSON.parse(text.replace(/^```(json)?|```$/g, '').trim()); } catch { throw new Error('The AI answer was not readable. Try again.'); }
  const seen = new Set<string>();
  const out = {
    title: String(a.title || '').replace(/\|/g, ',').replace(/\s+/g, ' ').trim().slice(0, 140),
    tags: (a.tags || []).map((t) => String(t).toLowerCase().replace(/[^a-z0-9 '&-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20).trim())
      .filter((t) => t && !seen.has(t) && !!seen.add(t)).slice(0, 13),
    desc: String(a.desc || '').trim().slice(0, 400),
    why: (a.why || []).slice(0, 3).map((w) => String(w).slice(0, 200)),
  };
  if (!out.title) throw new Error('The AI answer was empty. Try again.');
  cache.set(ck, { at: Date.now(), v: out });
  return out;
}

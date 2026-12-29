import { db, ok } from './db';
import { getSheet } from './sheet';
import { applyActual } from './sheetrows';
import { costFor, DEFAULT_COST_RATE, etsyFees, normCountry, type CostRow, type Item } from './parse';

const INBOX_DAYS = 45;

/**
 * Text that came out of emails (buyer names, buyer messages, personalisation, shop and product names)
 * is sent to the dashboard without < and > so it can never turn into code on the page, even where
 * the page puts it in as HTML. Links must be plain https addresses, photos must be Etsy's.
 */
const T = (v: unknown) => String(v ?? '').replace(/[<>]/g, '');
const URL_OK = (v: unknown) => (/^https:\/\/[^\s"'<>\\`]+$/.test(String(v || '')) ? String(v) : '');
const IMG_OK = (v: unknown) => (/^https:\/\/i\.etsystatic\.com\/[^\s"'<>\\`]+$/.test(String(v || '')) ? String(v) : '');
const cleanItems = (items: Item[]) => (Array.isArray(items) ? items : []).map((x) => {
  const o: Item = { n: T(x?.n), q: +x?.q || 0, p: +x?.p || 0 };
  const i = IMG_OK(x?.i);
  if (i) o.i = i;
  return o;
});

/** Everything the dashboard shows, in the same shape the Apps Script's getData() returned. */
export async function getData(userId: string) {
  const D = db();
  const [user, orders, shipped, deposits, inbox, costs, accs, sheet] = await Promise.all([
    D.from('users').select('goal').eq('id', userId).single(),
    D.from('orders').select('*').eq('user_id', userId).order('t', { ascending: true }).limit(20000),
    D.from('shipped').select('order_id,t,trk').eq('user_id', userId),
    D.from('deposits').select('t,amount,currency,store').eq('user_id', userId).order('t'),
    D.from('inbox').select('*').eq('user_id', userId).gte('t', new Date(Date.now() - INBOX_DAYS * 864e5).toISOString()).order('t', { ascending: false }).limit(200),
    D.from('costs').select('k,name,us,ov').eq('user_id', userId),
    D.from('gmail_accounts').select('id,home_store,last_sync,import_done,last_error,email').eq('user_id', userId),
    getSheet(userId),
  ]);

  // A sale email without a "Shop:" line (Etsy's "first sale" email) is saved as "Unknown":
  // show it under the shop of the Gmail it came from.
  const homeOf: Record<string, string> = {};
  ((accs.data || []) as { id: string; home_store: string }[]).forEach((a) => { if (a.home_store) homeOf[a.id] = a.home_store; });
  const CM: Record<string, CostRow> = {};
  // Rows whose key starts with "__al:" hold listings and settings (see listings.ts), not supplier costs.
  const costList = (ok(costs) as { k: string; name: string; us: number | null; ov: Record<string, number> }[]).filter((c) => !c.k.startsWith('__al:')).map((c) => {
    const ov: Record<string, number> = {};
    Object.keys(c.ov || {}).forEach((k) => { ov[normCountry(k)] = +c.ov[k]; });
    CM[c.k] = { n: c.name, us: c.us == null ? null : +c.us, ov };
    return { k: T(c.k), n: T(c.name), us: c.us == null ? null : +c.us, ov: c.ov || {} };
  });

  const shp: Record<string, { t: number; trk: string }> = {};
  (ok(shipped) as { order_id: string; t: string; trk: string }[]).forEach((s) => { shp[s.order_id] = { t: Date.parse(s.t), trk: s.trk }; });

  const out = (ok(orders) as Record<string, unknown>[]).map((r) => {
    const g = +(r.total as number) || 0, ref = +(r.refund as number) || 0;
    const fee = etsyFees(g, +(r.tax as number) || 0);
    const items = cleanItems(r.items as Item[]);
    const o: Record<string, unknown> & { g: number; ref: number; pay: number; cost: number; est: boolean; cc?: boolean | 's' } = {
      id: T(r.order_id), t: Date.parse(r.t as string), store: T((r.store === 'Unknown' || !r.store) && homeOf[r.account_id as string] ? homeOf[r.account_id as string] : r.store), g, fee, ref, pay: Math.max(0, g - fee - ref),
      cost: g * DEFAULT_COST_RATE,
      loc: r.lat != null && r.lng != null ? [T(r.city), T(r.country), +(r.lat as number), +(r.lng as number)] : null,
      est: true, items, b: T(r.buyer), cn: T(r.country), sm: T(r.supplier_msg), rf: ref > 0,
    };
    const c = costFor({ items, cn: String(r.country || ''), g }, CM);
    if (c !== null) { o.cost = c; o.cc = true; }
    const s = shp[r.order_id as string];
    if (s) { o.shp = s.t; if (s.trk) o.trk = T(s.trk); }
    // Real payout and supplier cost from the seller's profit sheet, when it is connected.
    return applyActual(o, sheet.rows[r.order_id as string], !!s);
  });

  const deps = (ok(deposits) as { t: string; amount: number; currency: string; store: string }[])
    .map((d) => ({ t: Date.parse(d.t), a: +d.amount, c: T(d.currency), store: T(d.store) }));

  const inb = (ok(inbox) as Record<string, unknown>[]).map((r) => ({
    id: T(r.item_key), t: Date.parse(r.t as string), s: T(r.store), l: T(r.level), c: T(r.type), ti: T(r.title), p: T(r.preview), u: URL_OK(r.link), g: URL_OK(r.mail_link), d: !!r.done,
  }));

  const a = ok(accs) as { last_sync: string | null; import_done: boolean; last_error: string; email: string }[];
  const checked = a.map((x) => x.last_sync || '').sort().pop() || '';

  return {
    orders: out,
    goal: +(ok(user) as { goal: number }).goal || 0,
    deposits: deps,
    fx: await depositFx(deps[deps.length - 1]?.c),
    inbox: inb,
    costs: costList,
    costRate: DEFAULT_COST_RATE,
    sheet: sheet.at ? { at: sheet.at, n: Object.keys(sheet.rows).length } : null,
    ver: String(Date.now()),
    checked,
  };
}

/** Store names for the store filter: every store seen in the seller's orders, most sales first. */
export async function storesOf(userId: string): Promise<string[]> {
  const rows = ok(await db().from('orders').select('store').eq('user_id', userId).limit(20000)) as { store: string }[];
  const n: Record<string, number> = {};
  rows.forEach((r) => { if (r.store && r.store !== 'Unknown') n[r.store] = (n[r.store] || 0) + 1; });
  const homes = ok(await db().from('gmail_accounts').select('home_store').eq('user_id', userId)) as { home_store: string }[];
  homes.forEach((h) => { if (h.home_store && !n[h.home_store]) n[h.home_store] = 0; });
  return Object.keys(n).sort((a, b) => n[b] - n[a]).map(T);
}

let fxCache: { at: number; rates: Record<string, number> } | null = null;

/** Exchange rate from USD to the currency of the seller's deposits (for showing payouts in their money). */
async function depositFx(cur?: string) {
  const code = ({ '₪': 'ILS', '€': 'EUR', '£': 'GBP', 'CA$': 'CAD', 'AU$': 'AUD' } as Record<string, string>)[cur || ''];
  if (!code) return null;
  try {
    if (!fxCache || Date.now() - fxCache.at > 6 * 3600e3) {
      const j = await (await fetch('https://open.er-api.com/v6/latest/USD')).json();
      fxCache = { at: Date.now(), rates: j.rates || {} };
    }
    const r = fxCache.rates[code];
    return r > 0 ? { cur, rate: r } : null;
  } catch {
    return null;
  }
}

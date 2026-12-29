/**
 * Real numbers from the seller's own profit sheet, per Etsy order: what Etsy paid out and what the
 * supplier cost. No imports here, so the tests can load this file on its own.
 */

/** [Etsy payout, supplier cost], in the shop's currency. null = not filled in on the sheet yet. */
export type Actual = [number | null, number | null];
export type Actuals = Record<string, Actual>;

export const MAX_ROWS = 20000;

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[^\d.-]/g, ''));
  return isFinite(n) && Math.abs(n) < 1e7 ? Math.round(n * 100) / 100 : null;
};
const add = (a: number | null, b: number | null) => (a === null ? b : b === null ? a : Math.round((a + b) * 100) / 100);

/** Checks the rows a sheet sent ([order number, payout, cost]). An order on two rows is added up. */
export function cleanRows(rows: unknown): Actuals {
  if (!Array.isArray(rows)) throw new Error('No rows');
  if (rows.length > MAX_ROWS) throw new Error('Too many rows');
  const out: Actuals = {};
  for (const r of rows) {
    if (!Array.isArray(r)) continue;
    const id = String(r[0] ?? '').replace(/\D/g, '');
    if (id.length < 7 || id.length > 14) continue;
    const pay = num(r[1]), cost = num(r[2]);
    if (pay === null && cost === null) continue;
    const old = out[id];
    out[id] = old ? [add(old[0], pay), add(old[1], cost)] : [pay, cost];
  }
  return out;
}

type Money = { g: number; ref: number; pay: number; cost: number; est: boolean; cc?: boolean | 's' };

/**
 * Puts the best known numbers on one order:
 *  - payout and supplier cost from the sheet win over the estimate;
 *  - an order refunded in full that never shipped has no supplier cost.
 * `est` false tells the dashboard the cost is real and must not be replaced by a per-product cost.
 */
export function applyActual<T extends Money>(o: T, a: Actual | undefined, shipped: boolean): T {
  if (a && a[0] !== null) o.pay = a[0];
  if (a && a[1] !== null) { o.cost = a[1]; o.cc = 's'; o.est = false; }
  else if (o.g > 0 && o.ref >= o.g - 0.01 && !shipped) { o.cost = 0; o.est = false; }
  return o;
}

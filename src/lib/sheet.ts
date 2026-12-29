import { createHmac, timingSafeEqual } from 'node:crypto';
import { db, ok } from './db';
import { env } from './env';
import { cleanRows, type Actuals } from './sheetrows';

/**
 * Profit sheet connection. A small script inside the seller's own Google Sheet sends order number,
 * Etsy payout and supplier cost to /api/sheet, so the sheet can stay private and A&L needs no access to it.
 * Kept in the "costs" table under one "__al:" key, like listings.ts (no extra table to set up).
 */
const KEY = '__al:sheet';

/** The secret in the seller's script. It can only send profit numbers for this one account. */
export function sheetToken(uid: string): string {
  return `${uid}.${createHmac('sha256', env.sessionSecret).update(`sheet:${uid}`).digest('base64url')}`;
}

/** The user id a token belongs to, or null. */
export function sheetUser(token: string): string | null {
  const uid = token.split('.')[0];
  if (!/^[0-9a-f-]{36}$/i.test(uid)) return null;
  const a = Buffer.from(sheetToken(uid)), b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b) ? uid : null;
}

export async function saveSheet(uid: string, rows: unknown): Promise<number> {
  const ov = cleanRows(rows), n = Object.keys(ov).length;
  // An empty or half-loaded sheet must not wipe the numbers already saved.
  if (!n) throw new Error('No orders found in the sheet');
  ok(await db().from('costs').upsert({ user_id: uid, k: KEY, name: '', us: null, ov, updated: new Date().toISOString() }));
  return n;
}

export async function getSheet(uid: string): Promise<{ at: number; rows: Actuals }> {
  const r = ok(await db().from('costs').select('ov,updated').eq('user_id', uid).eq('k', KEY).maybeSingle()) as { ov: Actuals; updated: string } | null;
  return r ? { at: Date.parse(r.updated) || 0, rows: r.ov || {} } : { at: 0, rows: {} };
}

export async function removeSheet(uid: string) {
  ok(await db().from('costs').delete().eq('user_id', uid).eq('k', KEY));
}

/** The script the seller pastes into their sheet (Extensions > Apps Script). */
export function sheetScript(uid: string): string {
  return `// A&L: sends order number, Etsy payout and supplier cost from this sheet to your dashboard.
// No names or addresses are sent. Run alSetup once; after that it runs by itself every 5 minutes.
var AL_URL = '${env.appUrl}/api/sheet';
var AL_TOKEN = '${sheetToken(uid)}'; // private: don't share it

function alSetup() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'alSync') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('alSync').timeBased().everyMinutes(5).create();
  PropertiesService.getScriptProperties().deleteProperty('AL_LAST');
  Logger.log(alSync());
}

function alSync() {
  var rows = [], tabs = 0;
  // The first tab that has the three columns. Copies of the report are not counted twice.
  SpreadsheetApp.getActive().getSheets().some(function (sh) {
    if (sh.isSheetHidden() || !sh.getLastRow()) return false;
    var v = sh.getDataRange().getValues();
    for (var h = 0; h < Math.min(10, v.length); h++) {
      var id = alCol(v[h], /^order\\s*(no|num|id|#)/i), pay = alCol(v[h], /payout/i), cost = alCol(v[h], /total price|supplier|cost/i);
      if (id < 0 || pay < 0 || cost < 0) continue;
      tabs++;
      for (var i = h + 1; i < v.length; i++) {
        var o = String(v[i][id]).trim().match(/^#?(\\d{7,14})$/);
        if (o) rows.push([o[1], alNum(v[i][pay]), alNum(v[i][cost])]);
      }
      return true;
    }
    return false;
  });
  if (!tabs) return 'Columns not found: Order No, Etsy Payout, Total Price';
  var body = JSON.stringify({ rows: rows }), P = PropertiesService.getScriptProperties();
  var sum = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, body));
  if (P.getProperty('AL_LAST') === sum) return 'No changes';
  var r = UrlFetchApp.fetch(AL_URL, { method: 'post', contentType: 'application/json', payload: body, headers: { Authorization: 'Bearer ' + AL_TOKEN }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('A&L: ' + r.getContentText().slice(0, 200));
  P.setProperty('AL_LAST', sum);
  return 'Sent: ' + r.getContentText();
}

function alCol(row, re) {
  for (var i = 0; i < row.length; i++) if (re.test(String(row[i]).trim())) return i;
  return -1;
}
function alNum(v) { return typeof v === 'number' ? v : null; }
`;
}

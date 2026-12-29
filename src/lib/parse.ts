/**
 * Reading Etsy emails. Ported from the A&L Apps Script (Code_v50), where these rules were
 * tuned on real Etsy emails. Keep them in step: a change here should match a reason seen in a real email.
 */

export type Item = { n: string; q: number; p: number; i?: string };
export type MailLike = { subject: string; html: string; plain: string; to: string; date: Date };

export type Sale = {
  id: string; store: string; total: number; tax: number; currency: string;
  items: Item[]; city: string; country: string; buyer: string; sm: string;
};

// Etsy fees, as on the Etsy order page: transaction fee 6.5% of the total without tax,
// payment processing 4.5% of the total plus about $0.30, and the sales tax goes back out of the payout.
export const TX_RATE = 0.065, PAY_RATE = 0.045, FEE_FIXED = 0.3;
export function etsyFees(total: number, tax = 0) { return TX_RATE * (total - tax) + PAY_RATE * total + FEE_FIXED + tax; }
/** Supplier cost when none is known (share of the order total). */
export const DEFAULT_COST_RATE = 0.35;

/**
 * Is this really an email from Etsy? The Gmail search "from:(etsy.com)" also finds emails from
 * addresses like etsy.com@fake.net or a sender NAMED "etsy.com", so anyone could mail a seller a fake
 * "You made a sale" email (fake orders, fake alerts, harmful text). The sender address must end in
 * etsy.com, and when Gmail's own sender check (DMARC) failed, the email is a fake.
 */
export function fromEtsy(from: string, auth = ''): boolean {
  const addr = ((from || '').match(/<([^<>]+)>\s*$/) || [, from || ''])[1].trim().toLowerCase();
  const dom = addr.split('@').pop() || '';
  if (!addr.includes('@') || !/(^|\.)etsy\.com$/.test(dom)) return false;
  if (/\bdmarc=fail\b/i.test(auth || '')) return false;
  return true;
}

/** Turns an email's HTML into plain lines of text. Etsy product photos stay as "[[img url]]" lines. */
export function htmlText(html: string): string {
  if (!html) return '';
  return html.replace(/<(style|script)[\s\S]*?<\/\1>/gi, '')
    .replace(/<img\b[^>]*?\ssrc\s*=\s*["']([^"']+)["'][^>]*>/gi, (_x, u: string) =>
      /etsystatic\.com/i.test(u) && /\/il\/|il_\d/i.test(u) ? '\n[[img ' + u.replace(/&amp;/g, '&') + ']]\n' : '')
    .replace(/<br\s*\/?>|<\/(p|div|tr|td|th|li|h\d|table)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&').replace(/&ndash;/g, '–').replace(/&mdash;/g, '—').replace(/&times;/g, '×')
    .replace(/&rsquo;|&lsquo;/g, "'").replace(/&rdquo;|&ldquo;/g, '"').replace(/&deg;/g, '°').replace(/&hellip;/g, '…')
    .replace(/&#(\d+);/g, (_x, n: string) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_x, n: string) => String.fromCharCode(parseInt(n, 16)))
    .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).join('\n');
}

export function bodyOf(m: MailLike) { return htmlText(m.html) || m.plain || ''; }

/** The shop name from the line "Shop: KazeCeramicsStudio", or '' when the email has none. */
export function shopOf(text: string): string {
  const s = (text.match(/Shop\s*:\s*([^\n]+)/i) || [])[1];
  return s ? s.trim().slice(0, 60) : '';
}

/** The shop name from a link to the shop (etsy.com/shop/Name), for emails with no "Shop:" line. */
export function shopFromLinks(html: string): string {
  const n: Record<string, number> = {};
  for (const m of (html || '').matchAll(/etsy\.com\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?shop\/([A-Za-z0-9]{3,40})/gi)) n[m[1]] = (n[m[1]] || 0) + 1;
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || '';
}

export function parseSale(m: MailLike): Sale | null {
  const subj = m.subject || '', body = bodyOf(m), all = subj + '\n' + body;
  const id = (all.match(/Order\s*(?:number(?:\s*is)?|no\.?)?\s*[#:]?\s*#?\s*(\d{7,})/i) || [])[1];
  if (!id) return null;
  const amt = subj.match(/\[\s*([^\d\s,[]{0,4})\s*([\d,]+(?:\.\d{1,2})?)/) ||
    body.match(/Order\s*total\s*:?\s*([^\d\s]{0,4})\s*([\d,]+(?:\.\d{1,2})?)/i);
  const total = amt ? parseFloat(amt[2].replace(/,/g, '')) : 0;
  const currency = amt && amt[1] ? amt[1].trim() : '$';
  const addr = shipTo(body);
  const tx = body.match(/(?:sales\s*)?tax(?:es)?\s*(?:paid by buyer|collected)?\s*:?\s*[^\d\n]{0,4}\s*([\d,]+\.\d{2})/i);
  let tax = tx ? parseFloat(tx[1].replace(/,/g, '')) : 0;
  if (tax >= total) tax = 0;
  return {
    id, store: shopOf(body) || shopFromLinks(m.html), total, tax, currency, items: itemsOf(body), city: addr.city, country: addr.country,
    buyer: addr.name ? addr.name + (addr.city ? ', ' + addr.city : '') : '', sm: supplierMsg(body),
  };
}

export function shortTitle(t: string) {
  const s = t.split(/\s[|,\-–]\s|,\s|\s\|/)[0].trim();
  return s.length > 60 ? s.slice(0, 57) + '...' : s;
}

/** Products in the email: the title above each "Shop:" line, with quantity, price and photo. */
export function itemsOf(body: string): Item[] {
  const L = body.split('\n').map((x) => x.trim()).filter(String), out: Item[] = [];
  const anchor = L.some((x) => /^Shop\s*:/i.test(x)) ? /^Shop\s*:?$|^Shop\s*:/i : /^Transaction ID\s*:/i;
  const skip = /^(quantity|price|transaction|shop|personali[sz]ation|choose|size|colou?r|style|order|item|ship|qty|sku|variation|note|total|subtotal|view|learn|congratulations|your order)/i;
  for (let i = 0; i < L.length; i++) {
    if (!anchor.test(L[i])) continue;
    let t = '';
    for (let j = i - 1; j >= Math.max(0, i - 12); j--) {
      const c = L[j];
      if (c.length > 12 && c.indexOf(':') < 0 && !skip.test(c) && !/^\$?[\d.,\s]+$/.test(c)) { t = c; break; }
    }
    let q = 1, pr = 0;
    for (let k = i + 1; k < Math.min(L.length, i + 12); k++) {
      if (/^Shop\s*:/i.test(L[k])) break;
      const two = L[k] + ' ' + (L[k + 1] || '');
      const mq = two.match(/^Quantity\s*:?\s*(\d+)/i), mp = two.match(/^(?:Item\s*)?Price\s*:?\s*[^\d]{0,4}([\d,]+\.\d{2})/i);
      if (mq) q = +mq[1];
      if (mp) pr = parseFloat(mp[1].replace(/,/g, ''));
      if (!pr && mq) { const mp2 = (L[k + 1] || '').match(/^[^\d\s]{0,4}\s*([\d,]+\.\d{2})$/); if (mp2) pr = parseFloat(mp2[1].replace(/,/g, '')); }
    }
    let img = '';
    for (let j2 = i - 1; j2 >= Math.max(0, i - 25); j2--) {
      const mi = L[j2].match(/^\[\[img (\S+)\]\]$/);
      if (mi) { img = mi[1]; break; }
      if (j2 < i - 1 && /^Shop\s*:/i.test(L[j2])) break;
    }
    if (t) out.push(img ? { n: shortTitle(t), q, p: pr, i: img } : { n: shortTitle(t), q, p: pr });
  }
  return out;
}

/** Buyer name, city and country from the shipping address. The street is not kept. */
export function shipTo(body: string): { city: string; country: string; name: string } {
  const lines = body.split(/\n/).map((s) => s.trim());
  let start = -1;
  for (let i = 0; i < lines.length; i++) if (/^(shipping address|ship to|deliver to)\b/i.test(lines[i])) { start = i + 1; break; }
  if (start < 0) return { city: '', country: '', name: '' };
  const block: string[] = [];
  for (let j = start; j < lines.length && block.length < 8; j++) {
    if (!lines[j]) { if (block.length > 2) break; else continue; }
    if (/^(purchase|shipping|order|item|quantity|subtotal|total|note|view|ship by|we'?re|sell with|learn|payment)\b/i.test(lines[j])) break;
    block.push(lines[j]);
  }
  if (block.length < 2) return { city: '', country: '', name: '' };
  let country = block[block.length - 1], cityLine = block[block.length - 2];
  if (/\d/.test(country)) { cityLine = country; country = 'United States'; }
  const postcode = (l: string) => /\d/.test(l) && /^[A-Za-z0-9 -]{3,10}$/.test(l) && !/[A-Za-z]{3,}/.test(l);
  if (postcode(cityLine) && block.length >= 4) cityLine = block[block.length - 3];
  let city = cityLine.split(',')[0].replace(/[\d-]+/g, '').trim();
  if (city === city.toUpperCase()) city = city.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  let name = block.length >= 3 ? block[0].replace(/\s+/g, ' ').trim().slice(0, 60) : '';
  if (/\d/.test(name)) name = '';
  return { city, country, name };
}

/** Every option the buyer chose for each product ("Size: L", "Lamp Base Color: Chrome", personalization...): one list of lines per product. */
export function optionsOf(body: string): string[][] {
  // Empty lines are dropped first: Etsy's email has many of them, and they used to hide the options that are further from the "Shop:" line.
  const L = body.split('\n').map((x) => x.trim()).filter(String), out: string[][] = [];
  const anchor = L.some((x) => /^Shop\s*:/i.test(x)) ? /^Shop\s*:/i : /^Transaction ID\s*:/i;
  const img = /^\[\[img /, notOption = /^(quantity|qty|price|item price|item total|transaction|transaction id|shop|sku|order|order number|order date|order total|total|subtotal|shipping|shipping price|shipping total|sales tax|tax|discount|coupon|processing time|ship by|ships by|dispatch by|estimated delivery|ready to ship)$/i;
  for (let i = 0, prev = -1; i < L.length; i++) {
    if (!anchor.test(L[i])) continue;
    // This product's lines: from its photo (or the previous product) down to its "Shop:" line.
    const v: string[] = [];
    let from = prev + 1, photo = false, open = false;
    for (let j = i - 1; j > prev; j--) if (img.test(L[j])) { from = j + 1; photo = true; break; }
    // The first line under the photo is the title. It can have a colon, so it is not read as an option.
    if (photo && i - from > 0 && (L[from].indexOf(':') < 0 || L[from].length > 70)) from++;
    for (let k = from; k < i; k++) {
      const m = L[k].match(/^([^:]{1,60}?)\s*:\s*(.*)$/);
      if (m && !/^https?$/i.test(m[1])) {
        open = false;
        if (notOption.test(m[1])) continue;
        let val = m[2];
        if (!val && k + 1 < i && L[k + 1].indexOf(':') < 0) val = L[++k]; // the value is on the next line
        if (!val || /^not requested/i.test(val)) continue;
        const name = m[1].replace(/^(please\s+)?(choose|select|pick)\s+((your|a|an|the)\s+)?/i, '') || m[1];
        v.push(name.charAt(0).toUpperCase() + name.slice(1) + ': ' + val);
        open = /^personali[sz]ation/i.test(name);
      } else if (open) v[v.length - 1] += ' ' + L[k]; // a personalization text of several lines
    }
    out.push(v);
    prev = i;
  }
  return out;
}

/** A ready message for the supplier: every option of each product and the full shipping address. */
export function supplierMsg(body: string): string {
  const L = body.split('\n').map((x) => x.trim()), q = itemsOf(body), opts = optionsOf(body);
  const parts = opts.map((v, k) => {
    const x = q[k] || ({} as Item), l = v.length ? v.slice() : (x.n ? [x.n] : []);
    if ((x.q || 1) > 1) l.push('Quantity: ' + x.q);
    if (opts.length > 1) l.unshift('Item ' + (k + 1) + (v.length && x.n ? ': ' + x.n : ':'));
    return l.join('\n');
  }).filter(String);
  let start = -1;
  for (let j = 0; j < L.length; j++) if (/^(shipping address|ship to|deliver to)\b/i.test(L[j])) { start = j + 1; break; }
  const addr: string[] = [];
  if (start >= 0) for (let k2 = start; k2 < L.length && addr.length < 9; k2++) {
    if (!L[k2]) { if (addr.length > 2) break; else continue; }
    if (/^(purchase|shipping|order|item|quantity|subtotal|total|note|view|ship by|we'?re|sell with|learn|payment)\b/i.test(L[k2])) break;
    addr.push(L[k2].replace(/\s+/g, ' '));
  }
  if (!addr.length) return '';
  return 'Hi guys we made a sale\n\n' + parts.join('\n\n') + (parts.length ? '\n\n' : '') + addr.join('\n');
}

/** "Your shipping notification sent to ..." email: order number and tracking number. */
export function parseShipped(m: MailLike): { id: string; trk: string } | null {
  const text = bodyOf(m), all = (m.subject || '') + '\n' + text;
  const id = (all.match(/Receipt\s*(?:number|no\.?)?\s*[#:]?\s*#?\s*(\d{7,})/i) || all.match(/Order\s*(?:number|no\.?)?\s*[#:]?\s*#?\s*(\d{7,})/i) || [])[1];
  if (!id) return null;
  const tk = text.match(/Tracking\s*(?:number|#|no\.?)?\s*:?\s*([A-Z0-9][A-Z0-9\- ]{7,30}[A-Z0-9])/i);
  return { id, trk: tk ? tk[1].replace(/\s+/g, '') : '' };
}

/** Etsy deposit email: amount and currency of money on the way to the bank. */
export function parseDeposit(m: MailLike): { amount: number; currency: string; store: string } | null {
  const subj = m.subject || '', body = bodyOf(m), all = subj + '\n' + body;
  if (/made a sale|order|refund|review|message|listing/i.test(subj) && !/deposit/i.test(subj)) return null;
  const re = /(US\$|CA\$|AU\$|\$|₪|€|£|ILS|USD|EUR|GBP)\s?([\d,]+(?:\.\d{1,2})?)|([\d,]+(?:\.\d{1,2})?)\s?(₪|ILS|USD|EUR|GBP)/;
  const near = all.match(new RegExp('deposit[\\s\\S]{0,160}?' + re.source, 'i')) || all.match(re);
  if (!near) return null;
  const g = near.slice(-4);
  let cur = g[0] || g[3];
  const amount = parseFloat(String(g[1] || g[2]).replace(/,/g, ''));
  if (!amount) return null;
  cur = ({ 'US$': '$', USD: '$', ILS: '₪', EUR: '€', GBP: '£' } as Record<string, string>)[cur] || cur;
  return { amount, currency: cur, store: shopOf(body) };
}

/**
 * Refund email ("You've issued a refund", "Refund for order #...").
 * Not in the Apps Script (refunds came from the user's own sheets there): best guess, check on a real email.
 */
export function parseRefund(m: MailLike): { id: string; amount: number } | null {
  const subj = m.subject || '';
  if (!/refund/i.test(subj)) return null;
  const all = subj + '\n' + bodyOf(m);
  const id = (all.match(/(?:Order|Receipt)\s*(?:number|no\.?)?\s*[#:]?\s*#?\s*(\d{7,})/i) || [])[1];
  if (!id) return null;
  const a = all.match(/refund(?:ed)?(?:\s*amount)?\s*(?:of|:)?\s*[^\d\n]{0,5}\s*([\d,]+\.\d{2})/i);
  return { id, amount: a ? parseFloat(a[1].replace(/,/g, '')) : 0 };
}

export type InboxHit = { l: string; c: string; title: string; p: string; link: string; text: string; isCase: boolean; closed: boolean; ord: string };

/** Sorts one Etsy email into a type and urgency, or null when it is not important. */
export function classifyEtsy(m: MailLike): InboxHit | null {
  let subj = (m.subject || '').replace(/\s+/g, ' ').trim();
  const html = m.html || '', text = bodyOf(m);
  const head = subj + '\n' + text.slice(0, 1500);
  let l: string, c: string, isCase = false;
  if (/made a sale|you sold|order confirmed|new order/i.test(subj)) return null;
  if (/funds|deposit|payout|on (its|the) way/i.test(subj)) { l = 'i'; c = 'pay'; }
  else if (/\bcase\b|dispute|not received|not as described|chargeback/i.test(head)) { l = 'u'; c = 'case'; isCase = true; }
  else if (/deactivat|suspend|violat|policy|action (is )?required|restrict|verify your|past due|payment (failed|declined)|removed your listing|listing (was |has been )?removed|account (is )?(on hold|limited)/i.test(subj)) { l = 'u'; c = 'acct'; }
  else if (/message|conversation|sent you|wrote to you|question/i.test(subj)) { l = 'r'; c = 'msg'; }
  else if (/review/i.test(subj)) {
    c = 'rev';
    const sm = head.match(/(\d)\s*(?:-|\s)?\s*star|(\d)\s*out of\s*5|rated[^\d]{0,20}(\d)/i), n = sm ? +(sm[1] || sm[2] || sm[3]) : 0;
    l = n && n <= 3 ? 'r' : 'i';
    if (n) subj = subj + ' (' + n + '★)';
  }
  else if (/refund|cancel/i.test(subj)) { l = 'i'; c = 'case'; }
  else if (/\bbill\b|statement|invoice|your fees/i.test(subj)) { l = 'i'; c = 'acct'; }
  else return null;
  const title = subj.replace(/^((re|fwd?)\s*:\s*)+/i, '').replace(/^(etsy( conversations)?\s*[:\-–]\s*)/i, '').replace(/^Etsy Conversation with /i, 'Message from ').slice(0, 110);
  const skip = /^(hi|hello|dear|view|reply|etsy|unsubscribe|privacy|help|copyright|this email|you received|download|get the app|\[\[img)/i;
  const lines = text.split('\n').map((x) => x.trim()).filter((x) => x.length > 25 && !skip.test(x) && x.indexOf(title.slice(0, 20)) < 0);
  const p = lines.slice(0, 2).join(' ').slice(0, 240);
  // Etsy wraps its links in tracking addresses: take an Etsy link whose button says reply/view/respond, else a direct page.
  let A: { u: string; t: string }[] = [];
  const re = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let mm: RegExpExecArray | null;
  while ((mm = re.exec(html))) A.push({ u: mm[1].replace(/&amp;/g, '&'), t: mm[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() });
  A = A.filter((a) => /^https:\/\/[^/]*etsy\.com\//i.test(a.u) && !/unsubscribe|privacy|legal|terms|settings\/email|emails\/|apps?\.|play\.google|itunes/i.test(a.u));
  const btn = A.filter((a) => /reply|respond|view|see|open|read|go to|manage|review|appeal/i.test(a.t) && a.t.length < 40)[0];
  const ord = (head.match(/(?:Order|Receipt)\s*(?:number|no\.?)?\s*#?\s*(\d{7,})/i) || [])[1] || '';
  const direct = ({
    msg: 'https://www.etsy.com/messages',
    case: ord ? 'https://www.etsy.com/your/orders/sold?order_id=' + ord : 'https://www.etsy.com/your/orders/sold',
    rev: 'https://www.etsy.com/your/shops/me/reviews',
    acct: 'https://www.etsy.com/your/shops/me/dashboard',
    pay: 'https://www.etsy.com/your/account/payments',
  } as Record<string, string>)[c];
  const closed = isCase && /clos(ed|ing)|resolved|has been (settled|decided)|refund(ed)? (was|has been) issued|case (is )?over/i.test(subj + '\n' + text.slice(0, 800));
  return { l, c, title, p, link: btn ? btn.u : direct, text, isCase, closed, ord };
}

// ---------- Supplier cost per product ----------

/** Same product key as the dashboard: the listing photo id, else a cleaned title. */
export function pKey(x: { i?: string; n?: string }): string {
  const m = String(x.i || '').match(/\/il\/[^/]+\/(\d+)\//);
  if (m) return 'i' + m[1];
  return 't' + String(x.n || '').toLowerCase().replace(/\b\d+\s*(cm|mm|in|inch|")\b/g, '').replace(/[^a-z ]/g, ' ').split(/\s+/).filter((w) => w.length > 2).slice(0, 4).join(' ');
}

export function normCountry(c: string): string {
  c = String(c || '').trim().toLowerCase();
  if (/^(us|usa|united states( of america)?)$/.test(c)) return 'united states';
  if (/^(uk|gb|great britain|england|scotland|wales)$/.test(c)) return 'united kingdom';
  return c;
}

export type CostRow = { n: string; us: number | null; ov: Record<string, number> };

/** Supplier cost of one order from the product costs, or null when no product in it has a cost. */
export function costFor(o: { items: Item[]; cn: string; g: number }, CM: Record<string, CostRow>): number | null {
  const its = o.items || [], n = its.length, cn = normCountry(o.cn);
  if (!n) return null;
  let known = 0, sum = 0;
  its.forEach((x) => {
    const c = CM[pKey(x)];
    if (!c) return;
    const v = cn && c.ov[cn] != null ? c.ov[cn] : c.us;
    if (v == null) return;
    sum += v * (x.q || 1);
    known++;
  });
  if (!known) return null;
  if (known < n) sum += (o.g * (n - known) / n) * DEFAULT_COST_RATE;
  return Math.round(sum * 100) / 100;
}

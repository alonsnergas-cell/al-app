import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromEtsy, parseSale, classifyEtsy, parseShipped, parseDeposit, parseRefund, costFor, pKey, etsyFees } from '../src/lib/parse.ts';

// A made-up sale email (address lines in one cell, split by <br>) in the layout the parser was tuned on (no real buyer data).
const SALE_HTML = `<html><body><table>
<tr><td>Congratulations on your sale!</td></tr>
<tr><td>Your order number is 3501234567</td></tr>
<tr><td><img src="https://i.etsystatic.com/12345/r/il/abcdef/5551234567/il_75x75.5551234567_x1y2.jpg"></td></tr>
<tr><td>Japanese Rice Paper Pendant Lamp, Handmade Washi Light</td></tr>
<tr><td>Size: Large - 60 cm</td></tr>
<tr><td>Shop: LanternStudio</td></tr>
<tr><td>Quantity: 2</td></tr>
<tr><td>Price: $64.50</td></tr>
<tr><td>Order total: $129.00</td></tr>
<tr><td>Sales tax: $8.40</td></tr>
<tr><td>Shipping address</td></tr>
<tr><td>Jane Example<br>12 Sample Street<br>Lyon, 69001<br>France</td></tr>
<tr><td></td></tr>
<tr><td>View the invoice</td></tr>
</table></body></html>`;

const mail = (subject: string, html: string) => ({ subject, html, plain: '', to: 'me@example.com', date: new Date('2026-12-01T10:00:00Z') });

test('reads a sale email', () => {
  const s = parseSale(mail('You made a sale on Etsy - Ship by Dec 5 - [$129.00, Order #3501234567]', SALE_HTML))!;
  assert.equal(s.id, '3501234567');
  assert.equal(s.total, 129);
  assert.equal(s.currency, '$');
  assert.equal(s.tax, 8.4);
  assert.equal(s.store, 'LanternStudio');
  assert.equal(s.city, 'Lyon');
  assert.equal(s.country, 'France');
  assert.equal(s.buyer, 'Jane Example, Lyon');
  assert.equal(s.items.length, 1);
  assert.equal(s.items[0].n, 'Japanese Rice Paper Pendant Lamp');
  assert.equal(s.items[0].q, 2);
  assert.equal(s.items[0].p, 64.5);
  assert.match(s.items[0].i || '', /etsystatic/);
  assert.match(s.sm, /\n\nSize: Large - 60 cm\nQuantity: 2\n\nJane Example/);
});

test('supplier message lists every option, even far above the Shop line', () => {
  const gap = '<tr><td></td></tr>'.repeat(6);
  const html = SALE_HTML.replace('<tr><td>Size: Large - 60 cm</td></tr>',
    '<tr><td>Lamp Base Color: Chrome</td></tr>' + gap + '<tr><td>Choose Your Size: L - 48 cm</td></tr>' + gap + '<tr><td>Personalization: Not requested on this item.</td></tr>');
  const s = parseSale(mail('You made a sale on Etsy - [$129.00, Order #3501234567]', html))!;
  assert.match(s.sm, /\n\nLamp Base Color: Chrome\nSize: L - 48 cm\nQuantity: 2\n\nJane Example/);
});

test('no order number means not a sale', () => {
  assert.equal(parseSale(mail('Hello', '<p>Nothing</p>')), null);
});

test('sorts other Etsy emails', () => {
  assert.equal(classifyEtsy(mail('Etsy Conversation with Noa', '<p>Hi, can you ship by Friday? I need it as a gift for my mother.</p>'))!.c, 'msg');
  const c = classifyEtsy(mail('A case was opened for Order #3501234567', '<p>The buyer says the item was not received.</p>'))!;
  assert.equal(c.c, 'case');
  assert.equal(c.l, 'u');
  assert.equal(c.ord, '3501234567');
  assert.equal(classifyEtsy(mail('You made a sale on Etsy', '')), null);
  assert.equal(classifyEtsy(mail('Etsy newsletter: holiday tips', '<p>tips</p>')), null);
});

test('shipping, deposit and refund emails', () => {
  assert.deepEqual(parseShipped(mail('Your shipping notification sent to Jane', '<p>Receipt #3501234567</p><p>Tracking number: LX123456789FR</p>')), { id: '3501234567', trk: 'LX123456789FR' });
  assert.deepEqual(parseDeposit(mail('Your deposit is on its way', '<p>A deposit of ₪5,217.40 is on its way to your bank.</p>')), { amount: 5217.4, currency: '₪', store: '' });
  assert.deepEqual(parseRefund(mail('You issued a refund for order #3501234567', '<p>Refund amount: $45.00</p>')), { id: '3501234567', amount: 45 });
});

test('supplier cost per product', () => {
  const items = [{ n: 'Japanese Rice Paper Pendant Lamp', q: 2, p: 64.5, i: 'https://i.etsystatic.com/12345/r/il/abcdef/5551234567/il_75x75.jpg' }];
  const k = pKey(items[0]);
  assert.equal(k, 'i5551234567');
  assert.equal(costFor({ items, cn: 'France', g: 129 }, { [k]: { n: 'x', us: 20, ov: { france: 25 } } }), 50);
  assert.equal(costFor({ items, cn: 'USA', g: 129 }, { [k]: { n: 'x', us: 20, ov: {} } }), 40);
  assert.equal(costFor({ items, cn: 'USA', g: 129 }, {}), null);
  assert.ok(Math.abs(etsyFees(100, 0) - 11.3) < 1e-9);
});

test('only real Etsy senders are read (fake "Etsy" emails are skipped)', () => {
  assert.equal(fromEtsy('Etsy <transaction@etsy.com>'), true);
  assert.equal(fromEtsy('"Etsy Conversations" <conversations@mail.etsy.com>'), true);
  assert.equal(fromEtsy('transaction@etsy.com'), true);
  assert.equal(fromEtsy('etsy.com <sales@fake-shop.net>'), false);
  assert.equal(fromEtsy('Etsy <etsy.com@gmail.com>'), false);
  assert.equal(fromEtsy('Etsy <hello@notetsy.com>'), false);
  assert.equal(fromEtsy('Etsy <x@etsy.com.evil.io>'), false);
  assert.equal(fromEtsy(''), false);
  assert.equal(fromEtsy('Etsy <transaction@etsy.com>', 'mx.google.com; dkim=pass; spf=pass; dmarc=pass (p=REJECT)'), true);
  assert.equal(fromEtsy('Etsy <transaction@etsy.com>', 'mx.google.com; spf=fail; dmarc=fail (p=REJECT)'), false);
});

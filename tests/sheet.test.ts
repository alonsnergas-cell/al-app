import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyActual, cleanRows } from '../src/lib/sheetrows.ts';

const order = (over = {}) => ({ g: 200, ref: 0, pay: 175, cost: 70, est: true, ...over });

test('sheet rows are cleaned: order number, blanks, zero, two rows of one order', () => {
  assert.deepEqual(cleanRows([
    ['#4100000009\r', 0, 0], ['4100000001', 177.32, 90.2], ['4100000002', 230.87, ''], ['4100000003', '', ''],
    ['', 5, 5], ['Total', 1, 1], ['4100000004', 10, 5], ['4100000004', 2.5, null],
  ]), { 4100000009: [0, 0], 4100000001: [177.32, 90.2], 4100000002: [230.87, null], 4100000004: [12.5, 5] });
  assert.throws(() => cleanRows('x'));
});

test('real payout and cost replace the estimate, and a zero cost counts as real', () => {
  assert.deepEqual(applyActual(order(), [177.32, 90.2], true), { g: 200, ref: 0, pay: 177.32, cost: 90.2, est: false, cc: 's' });
  const refunded = applyActual(order({ ref: 200, pay: 0 }), [0, 0], true);
  assert.equal(refunded.pay - refunded.cost, 0);
});

test('payout known, supplier cost not yet: cost stays an estimate', () => {
  assert.deepEqual(applyActual(order(), [180, null], false), { g: 200, ref: 0, pay: 180, cost: 70, est: true });
});

test('cancelled before shipping costs nothing; refunded after shipping keeps its cost', () => {
  assert.equal(applyActual(order({ ref: 200, pay: 0 }), undefined, false).cost, 0);
  assert.equal(applyActual(order({ ref: 200, pay: 0 }), undefined, true).cost, 70);
  assert.equal(applyActual(order({ ref: 20 }), undefined, false).cost, 70);
});

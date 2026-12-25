import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOutlook } from '../src/ui/outlookModel.js';

const rows = Array.from({ length: 36 }, (_, index) => ({ age: 60 + index, year: 2026 + index, total: index >= 30 ? 0 : 1000000 }));
const shortfall = { status: 'danger', firstShortfallAge: 90, firstShortfallYear: 2056 };
test('outlook locates age 90 on the same annual series as the balance curve', () => {
  const result = buildOutlook(rows, shortfall);
  assert.equal(result.shortfallRow, rows[30]);
  assert.equal(result.age, 90);
  assert.equal(result.depleted, true);
  assert.equal(result.headline, 'Your portfolio could run out at age');
  assert.equal(result.detail, 'You’ve planned through age 95, so that leaves 5 more years of expenses to cover.');
  assert.equal((result.shortfallRow.age - result.first.age) / (result.last.age - result.first.age), 30 / 35);
});
test('a first shortfall at or just before the last year describes the remaining time accurately', () => {
  const result = firstShortfallYear => buildOutlook(rows, {...shortfall, firstShortfallYear});
  assert.equal(result(rows.at(-1).year).detail,'That’s the final year you’ve planned for.');
  assert.equal(result(rows.at(-2).year).detail,'You’ve planned through age 95, so that leaves one more year of expenses to cover.');
});
test('cash-flow shortfall with remaining assets does not claim depletion', () => {
  const fundedAssets = rows.map(row => ({ ...row, total: 50000 }));
  const result = buildOutlook(fundedAssets, shortfall);
  assert.equal(result.depleted, false);
  assert.equal(result.headline, 'You could have a shortfall at age');
  assert.match(result.detail, /still have money in your accounts/);
});
test('unresolved calculations never receive an on-track headline', () => {
  const result = buildOutlook(rows, { status: 'ok' }, false);
  assert.equal(result.headline, 'We need a few more details');
  assert.equal(result.age, null);
  assert.equal(result.tone, 'caution');
  assert.equal(buildOutlook(rows, shortfall, false).label, 'Needs checking');
});
test('funded, thin margin, empty and single-year projections are supported', () => {
  assert.equal(buildOutlook(rows, { status: 'ok' }).age, 95);
  assert.equal(buildOutlook(rows, { status: 'ok' }).headline, 'Your plan could cover expenses through age');
  assert.equal(buildOutlook(rows, { status: 'warning' }).label, 'Little room for surprises');
  assert.match(buildOutlook(rows, { status: 'ok' }).detail, /through age 95/);
  assert.deepEqual(buildOutlook([], { status: 'ok' }).ticks, []);
  assert.deepEqual(buildOutlook([rows[0]], { status: 'ok' }).ticks, [60]);
});

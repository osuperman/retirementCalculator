import test from 'node:test';
import assert from 'node:assert/strict';
import { marketStatus } from '../src/ui/marketStatus.js';
import { rateLabel } from '../src/ui/useSpendingSearch.js';

const result = {
  numSims: 500, invalidRunCount: 0, blockers: [],
  fixed: {lower:0, upper:0}, flexible: {lower:0.82, upper:0.82},
};

test('dashboard hides old results during edits, errors, or a new run', () => {
  assert.equal(marketStatus({}), 'idle');
  for (const state of ['blocked','running','stale','error']) {
    assert.equal(marketStatus({result, [state]:true}), state);
  }
  assert.equal(marketStatus({result:{...result,blockers:[{}]}}), 'blocked');
});

test('market overview distinguishes zero successes from unavailable results', () => {
  assert.equal(marketStatus({result}), 'ready');
  assert.equal(rateLabel(result.fixed), '0.0%');
  assert.equal(marketStatus({result:{...result, invalidRunCount:500}}), 'unavailable');
  const incomplete = {...result, flexible:null};
  assert.equal(marketStatus({result:incomplete, flexible:true}), 'unavailable');
  assert.equal(marketStatus({result:incomplete, flexible:false}), 'ready');
});

test('incomplete market tests use the same bounds as risk analysis', () => {
  const partial = {...result, invalidRunCount:10, fixed:{lower:0.65,upper:0.67}};
  assert.equal(marketStatus({result:partial, flexible:false}), 'ready');
  assert.equal(rateLabel(partial.fixed), '65.0%–67.0%');
})

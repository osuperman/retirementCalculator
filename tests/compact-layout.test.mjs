import test from 'node:test';
import assert from 'node:assert/strict';
import { compactLayout } from '../src/ui/useCompactLayout.js';

test('laptop layout respects text size and roomier controls independently of contrast', () => {
  const standard = { size:'standard', space:false };
  assert.equal(compactLayout(true, standard), true);
  assert.equal(compactLayout(false, standard), false);
  assert.equal(compactLayout(true, { ...standard, contrast:true }), true);
  assert.equal(compactLayout(true, { ...standard, space:true }), false);
  assert.equal(compactLayout(true, { ...standard, size:'large' }), false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { dollars } from '../src/ui/moneyFormat.js';

test('dollar amounts show two digits for cents and none for whole dollars', () => {
  assert.equal(dollars.format(900000), '$900,000');
  assert.equal(dollars.format(981.4), '$981.40');
  assert.equal(dollars.format(0), '$0');
  assert.equal(dollars.format(-1234.5), '-$1,234.50');
});

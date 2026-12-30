import test from 'node:test';
import assert from 'node:assert/strict';
import { budgetDraftChanged } from '../src/ui/budgetDraft.js';

const row = {label:'Groceries', essential:400, extra:100, from:null, to:null};
const empty = {label:'', essential:0, extra:0, from:null, to:null};
const original = {level:'desired', items:[row], phases:[], entryUnit:1};

test('only changes to everyday spending entries count as unapplied', () => {
  const changed = patch => budgetDraftChanged(original, {...original, ...patch});
  assert.equal(changed({}), false);
  assert.equal(changed({items:[row, empty]}), false);
  assert.equal(changed({entryUnit:12}), false);
  for (const patch of [{label:'Travel'}, {essential:350}, {extra:0}, {from:65}, {to:80}]) {
    const edited = {...row, ...patch};
    assert.equal(changed({items:[edited]}), true);
    assert.equal(changed({items:[{...edited, ...row}]}), false);
  }
  assert.equal(changed({items:[row, {...empty, from:65}]}), true);
  assert.equal(changed({items:[row, {...empty, extra:50}]}), true);
  assert.equal(changed({items:[empty]}), true);
  assert.equal(changed({level:'essential'}), true);
  assert.equal(changed({phases:[{label:'Later', age:80, percent:90}]}), true);
});

test('retyping the same cents clears the warning after splitting a saved total', () => {
  const budget = extra => ({...original, items:[{...row, essential:400.10, extra}]});
  assert.equal(budgetDraftChanged(budget(400.30 - 400.10), budget(0.20)), false);
  assert.equal(budgetDraftChanged(budget(400.30 - 400.10), budget(0.21)), true);
});

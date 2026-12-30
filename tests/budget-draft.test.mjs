import test from 'node:test';
import assert from 'node:assert/strict';
import { budgetDraftChanged, refreshBudgetDraft } from '../src/ui/budgetDraft.js';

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

test('applying an alternative and undoing it keep the draft and update the annual fallback',()=>{
  const start={...original,simpleAnnual:60000};
  const initial=refreshBudgetDraft(null,start,'1/single','full');
  const draft={...start,items:[{...row,essential:850},empty],phases:[{label:'Travel',age:69,percent:110}]};
  const pending={...initial,draft};
  const lower=refreshBudgetDraft(pending,{...start,simpleAnnual:57000},'1/single','lower');
  assert.deepEqual(lower.draft,{...draft,simpleAnnual:57000});
  assert.equal(lower.editorKey,initial.editorKey);
  assert.equal(lower.original.simpleAnnual,57000);
  assert.match(lower.message,/draft is still here/);
  const undo=refreshBudgetDraft(lower,start,'1/single','full');
  assert.deepEqual(undo.draft,draft);
  assert.equal(budgetDraftChanged(undo.original,undo.draft),true);
  assert.equal(draft.simpleAnnual,60000);
});

test('budget drafts never follow a different plan or household and a matching applied budget is clean',()=>{
  const initial=refreshBudgetDraft(null,original,'1/single','before');
  const edited={...original,items:[{...row,essential:850}]};
  const pending={...initial,draft:edited};
  for (const scope of ['1/couple','2/single']) {
    const other=refreshBudgetDraft(pending,original,scope,'after');
    assert.equal(other.draft,original);
    assert.equal(other.message,'');
  }
  const applied=refreshBudgetDraft(pending,edited,'1/single','after');
  assert.equal(applied.draft,applied.original);
  assert.equal(applied.message,'');
});

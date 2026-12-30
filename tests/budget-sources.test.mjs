import test from 'node:test';
import assert from 'node:assert/strict';
import { zero, couple } from './fixtures.mjs';
import { searchCatalog } from '../src/ui/searchCatalog.js';
import { predict, searchAction, searchIndex } from '../src/ui/predictiveSearch.js';
import { spendingLevels } from '../src/ui/spendingPreviews.js';
import * as drafts from '../src/ui/budgetDraft.js';
import { monthFeedback } from '../src/ui/budgetLinks.js';
import { simulatePlan } from '../src/finance/engine.js';

test('BS01 a confirmed annual zero remains a current budget when previewing categories',()=>{
  const plan={...zero,baseExpenses:0,retirementSpendingZeroConfirmed:true};
  const draft={level:'desired',enabled:true,items:[{label:'Food',essential:250,desired:400}],phases:[]};
  const preview=drafts.monthlyPreview(plan,draft);
  assert.deepEqual([preview.hasCurrent,preview.first,preview.total,preview.change],[true,0,4800,400]);
  assert.equal(drafts.monthlyPreview({...plan,retirementSpendingZeroConfirmed:false},draft).hasCurrent,false);
  assert.equal(drafts.monthlyPreview({...plan,baseExpenses:4800},draft).change,0);
});

test('BS02 search distinguishes edit, view and explain for the words on the budget',()=>{
  const index=searchIndex(searchCatalog({inputs:zero}),new Map(),zero);
  for (const [query,action,destination] of [
    ['Tested budget','Explain','test'],['Desired','Edit','categories'],['Essentials only','Edit','essential'],
    ['Bills','View','bills'],['Set aside for tax','Explain','tax'],['Withdrawal needed','Explain','withdrawal'],
    ['Total so far','Explain','running'],['Current budget','Edit','current'],
  ]) {
    const item=predict(index,query).results[0];
    assert.equal(item?.budgetPart ?? item?.monthTopic,destination,query);
    assert.equal(searchAction(item),action,query);
  }
});

test('Search reaches the current budget, category fields, draft and separate test by new or familiar names',()=>{
  const index=searchIndex(searchCatalog({inputs:zero}),new Map(),zero);
  for (const [part,queries] of [
    ['current',['Everyday budget in your plan','Everyday spending in retirement','Current budget']],
    ['categories',['Edit categories','Everyday categories','Essentials and extras','Full desired budget']],
    ['essential',['Edit essentials','Essentials only']],
    ['units',['Enter amounts','Per month','Per year']],
    ['level',['Choose what to include','Change spending level','Monthly preview']],
    ['phases',['Change spending by age','Edit spending phases','Spending phases']],
    ['draft',['Review budget draft','Apply budget']],
    ['test',['Test a different budget','Tested budget']],
    ['how',['How the test works','How the spending test works']],
    ['travel',['Preview extra travel']],
    ['try',['Try another amount']],
  ]) {
    for (const query of queries) {
      const first=predict(index,query).results[0];
      assert.equal(first?.budgetPart,part,query);
    }
  }
});

test('BS03 the current budget and extras follow the active dates and phase, independently of the test',()=>{
  const plan={...zero,baseExpenses:68000,lifestyleBudget:{enabled:true,level:'desired',phases:[],
    items:[{label:'Groceries',essential:44000/12,desired:44000/12},{label:'Travel',essential:0,desired:2000}]}};
  const rows={summary:{calculationValid:true},yearlyData:[{age:60,phase:'retired'}]};
  const data=spendingLevels(plan,rows,{amount:100000});
  assert.equal(data.extras,24000);
  assert.equal(data.only,false);
  assert.equal(data.levels[1].monthly.toFixed(2),'5666.67');
  assert.equal(data.levels[2].monthly.toFixed(2),'8333.33');
  plan.lifestyleBudget.phases=[{label:'Later',age:61,percent:50}];
  assert.equal(spendingLevels(plan,rows,null).extras,24000);
  plan.lifestyleBudget.phases[0].age=60;
  assert.equal(spendingLevels(plan,rows,null).extras,12000);
  plan.lifestyleBudget.items[1].from=61;
  assert.equal(spendingLevels(plan,rows,null).extras,0);
  plan.lifestyleBudget.level='essential';
  plan.baseExpenses=44000;
  assert.equal(spendingLevels(plan,rows,null).only,true);
});

test('BS04 yearly amount and zero apply only to the household, never overwriting categories',()=>{
  const inputs={mode:'couple',couple:couple({salaryIncome:12000},{salaryIncome:18000},{baseExpenses:64000})};
  const original=structuredClone(inputs);
  const next=drafts.annualBudget(inputs,54000);
  assert.deepEqual(inputs,original);
  assert.deepEqual(next.couple.primary,original.couple.primary);
  assert.deepEqual(next.couple.spouse,original.couple.spouse);
  assert.equal(next.couple.shared.baseExpenses,54000);
  const none=drafts.annualBudget(next,0);
  assert.equal(none.couple.shared.retirementSpendingZeroConfirmed,true);
  assert.equal(drafts.annualBudget(none,.01).couple.shared.retirementSpendingZeroConfirmed,false);
  for (const amount of [-.01,null,NaN]) assert.equal(drafts.annualBudget(zero,amount),null);
  assert.equal(drafts.annualBudget({...zero,lifestyleBudget:{enabled:true}},54),null);
});

test('BS05 return feedback uses the selected month and preserves an unchanged January',()=>{
  const inputs={...zero,baseExpenses:12000,balanceCash:50000,expenseMonth:2,expenseYear:2026,expenseAmount:500};
  const rows=simulatePlan(inputs).yearlyData;
  const message=(month,applied=true)=>monthFeedback({context:{year:2026,month,label:'Selected month',need:1000},applied},inputs,rows);
  assert.match(message(1),/\$1,000 needed \(unchanged\)/);
  assert.match(message(2),/Previously \$1,000 needed. Now \$1,500 needed/);
  assert.match(message(2,false),/Canceled/);
});

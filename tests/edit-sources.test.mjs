import test from 'node:test';
import assert from 'node:assert/strict';
import {previewBudget,budgetDifference} from '../src/ui/scenarioComparison.js';
import {conversionLinks,differenceTarget} from '../src/ui/editSources.js';
import {couple,zero} from './fixtures.mjs';

test('ES01 • Annual previews show the actual amount and change relative to the current budget',()=>{
  assert.equal(budgetDifference(60000,51000),'$9,000 less (15%)');
  assert.equal(budgetDifference(60000,75000),'$15,000 more (25%)');
  assert.equal(budgetDifference(60000,57250),'$2,750 less (4.58%)');
  assert.equal(budgetDifference(60000,60000),'Same annual budget');
  assert.equal(budgetDifference(0,1200),'$1,200 more · No percentage from $0');
  assert.equal(budgetDifference(25000,25001),'$1 more (<0.01%)');
});

test('ES02 • Percentage and annual entries require a complete, positive target in cents',()=>{
  assert.equal(previewBudget(60000,'-15','percent'),51000);
  assert.equal(previewBudget(60000,'25','percent'),75000);
  assert.equal(previewBudget(60000,'0','percent'),60000);
  assert.equal(previewBudget(0,'5','percent'),null);
  assert.equal(previewBudget(0,'123.45','amount'),123.45);
  assert.equal(previewBudget(60000,'-99.99','percent'),6);
  assert.equal(previewBudget(60000,'-100','percent'),null);
  assert.equal(previewBudget(60000,'0.01','amount'),.01);
  assert.equal(previewBudget(60000,'1000000000000','amount'),1e12);
  for (const entry of ['',' ','0','-1','not a number','Infinity','0.001','1000000000000.01']) {
    assert.equal(previewBudget(60000,entry,'amount'),null);
  }
});

test('ES03 • Comparison routes retain the correct household, person and editable mode',()=>{
  const joint={mode:'couple',couple:couple()};
  assert.deepEqual(differenceTarget('couple.spouse.retirementAge',joint),{owner:'spouse',fields:['retirementAge']});
  assert.deepEqual(differenceTarget('couple.shared.inflation',joint),{owner:'shared',fields:['inflation']});
  assert.deepEqual(differenceTarget('baseExpenses',zero),{budget:true});
  assert.deepEqual(differenceTarget('couple.shared.lifestyleBudget',joint),{budget:true});
  assert.equal(differenceTarget('couple.primary.retirementAge',zero),null);
  assert.equal(differenceTarget('retirementAge',joint),null);
  assert.equal(differenceTarget('couple.shared.ssIncome',joint),null);
  assert.equal(differenceTarget('couple.primary.accountList.balance401k',joint),null);
  assert.equal(differenceTarget('pensionStartAge',zero),null);
});

test('ES04 • Yearly conversion links use actual or requested amounts per person within the selected period',()=>{
  const plan={mode:'couple',couple:couple({planThroughAge:66},
    {currentAge:62,retirementAge:64,planThroughAge:68,rothSchedule:{amounts:{65:10000}}})};
  const rows=[2026,2027,2028,2029,2030].map(year=>({year,ownerDetails:{
    primary:{conversion:year===2026 || year===2028 ? 4000 : 0},
    spouse:{conversion:year===2030 ? 9000 : 0}}}));
  assert.deepEqual(conversionLinks(plan,rows,rows,2028),[{owner:'primary',year:2028},{owner:'spouse',year:2030}]);
  assert.deepEqual(conversionLinks(plan,rows,rows.slice(2,4),2026),[{owner:'primary',year:2028},{owner:'spouse',year:2029}]);
  assert.deepEqual(conversionLinks(plan,rows,rows.slice(0,2),2026),[{owner:'primary',year:2026}]);
  assert.deepEqual(conversionLinks({...zero,retirementAge:61},[],[{year:2026}],2026),[]);
});

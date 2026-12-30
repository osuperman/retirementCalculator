import assert from 'node:assert/strict';
import test from 'node:test';
import { zero, couple } from './fixtures.mjs';
import { decisionSheet, decisionCsv, matchedResult } from '../src/ui/decisionReview.js';
import { comparisonChoices, projectChoice } from '../src/ui/savedComparison.js';

const first={count:500,funded:352,unresolved:0,lower:.704,upper:.704,seed:721};
const other={...first,funded:218,lower:.436,upper:.436};
const run={source:0,date:'Dec 30, 2026',scores:[first,other]};
test('DR01 · The chosen alternative minus the baseline in percentage points',()=>{
  assert.equal(matchedResult({},1,true),null);
  assert.equal(matchedResult(run,1,true).difference,-26.8);
  assert.deepEqual(matchedResult(run,1,true).rates,['70.4% (352 of 500)','43.6% (218 of 500)']);
  assert.equal(matchedResult({...run,scores:[other,first]},1,true).difference,26.8);
  assert.equal(matchedResult({...run,scores:[first,other,first]},2,true).difference,0);
  assert.equal(matchedResult(run,1,false).difference,null);
  const pending=matchedResult({...run,scores:[first,{...other,unresolved:1,upper:.438}]},1,true);
  assert.equal(pending.difference,null);
  assert.equal(pending.rates[1],'43.6%–43.8% (1 unresolved)');
});

const budget={...zero,balanceRoth:101000,baseExpenses:1000,inflation:.1,postReturn:.1};
const example=(a,b)=>({plans:[a,b].map(projectChoice),target:1,test:{}});
test('DR02 · Decision summary uses closing prices, omits private text and distinguishes missing costs',()=>{
  const x=example({...budget,name:'SECRET'}, {...budget,baseExpenses:2000});
  assert.deepEqual(decisionSheet(x,true).rows.at(-1),['Ending portfolio value','$100,000','$99,000']);
  const sheet=decisionSheet(x,false);
  assert.deepEqual(sheet.rows.at(-1),['Ending portfolio value','$110,000','$108,900']);
  assert.equal(sheet.summary,'Plan B could end with $1,100 less than Plan A.');
  assert.doesNotMatch(decisionCsv(sheet),/SECRET|of 500/);
  assert.equal(decisionSheet(example(budget,zero),true),null);
  assert.equal(decisionSheet(example(budget,{...zero,retirementSpendingZeroConfirmed:true}),true).rows[2][2],'$0');
});
test('DR03 · Each plan keeps its own calendar, both ages and first unpaid year',()=>{
  const duo={mode:'couple',couple:couple({name:'SECRET 1',balanceRoth:101000},
    {name:'SECRET 2',currentAge:58,retirementAge:58,planThroughAge:59},{baseExpenses:1000})};
  const pair=example(duo,{...zero,baseExpenses:25000});
  const sheet=decisionSheet({...pair,test:run},false,2027);
  assert.deepEqual(sheet.rows[4],['First projected shortfall','None in this plan','2026 · Age 60']);
  assert.deepEqual(sheet.rows[7],['Year under review','2027 · Ages 61 / 59','Outside plan']);
  assert.equal(sheet.rows[8][2],'—');
  assert.equal(sheet.questions.length,2);
  assert.match(sheet.market,/No rate difference/);
  assert.doesNotMatch(decisionCsv(sheet),/SECRET|26\.8/);
});

test('DR05 · An expired preview cannot silently become another plan in any slot',()=>{
  const saved=['a','b','c'].map(id=>({id,name:id,inputs:budget}));
  const edit={...budget,baseExpenses:3000};
  for (const draft of [null,edit]) {
    for (const selected of [['saved:a','preview'],['preview','saved:a'],['saved:a','saved:b','preview']]) {
      const stale=comparisonChoices(saved,'b',draft,selected);
      assert.deepEqual(stale.items.map(p=>p.key),selected);
      assert.equal(stale.expired,true);
      assert.equal(stale.items.find(p=>p.key==='preview').inputs,undefined);
      assert.equal(decisionSheet({...example(budget,edit),expired:true},false),null);
      const fresh=comparisonChoices(saved,'b',draft,selected,'',{label:'Preview',inputs:edit});
      assert.ok(!fresh.expired);
      assert.equal(fresh.items.find(p=>p.key==='preview').inputs,edit);
    }
  }
});

test('DR06 · A hidden plan missing spending explains why the group test is unavailable',()=>{
  const review=example(budget,budget);
  const a=decisionSheet({...review,plans:[...review.plans,projectChoice(zero)]},false);
  assert.match(a.market,/Plan C/);
  assert.doesNotMatch(a.market,/Test both plans/);
  const b=decisionSheet({...review,plans:[...review.plans,projectChoice(budget)]},false);
  assert.doesNotMatch(b.market,/Plan C/);
  assert.deepEqual(a.rows,b.rows);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { zero, couple } from './fixtures.mjs';
import { comparisonChoices, comparisonReport, projectChoice } from '../src/ui/savedComparison.js';
import { baselineChanges } from '../src/ui/baselineChanges.js';
import { pairedMarkets } from '../src/finance/pairedMarkets.js';
import { marketGenerator } from '../src/finance/risk.js';

test('choices keep distinct saved plans even for duplicate names, edits and deleted IDs', () => {
  const saved = ['one','two'].map(id => ({id,name:'Family',inputs:zero}));
  const before = structuredClone(saved);
  const {a,b} = comparisonChoices(saved,'two',null);
  assert.equal(a.id,'two');
  assert.equal(b.id,'one');
  assert.notEqual(a.label,b.label);
  const edited = {...zero,baseExpenses:15000};
  const withDraft = comparisonChoices(saved,'one',edited,[b.key,'draft']);
  assert.equal(withDraft.b.inputs,edited);
  const deleted = comparisonChoices(saved.slice(1),'two',edited,[b.key,a.key]);
  assert.equal(deleted.a.id,'two');
  assert.equal(deleted.b.key,'draft');
  assert.equal(comparisonChoices([],null,edited).b,undefined);
  assert.deepEqual(saved,before);
});

test('annual cash flows align by date, missing years stay blank and real balances use closing prices', () => {
  const a = projectChoice({...zero,balanceCash:110000,baseExpenses:10000,inflation:.1,planThroughAge:61});
  const b = projectChoice({...zero,projectionStartYear:2027,balanceCash:70000,baseExpenses:20000,planThroughAge:61});
  const r = comparisonReport(a,b,true);
  assert.deepEqual(r.years.map(row => row.year),[2026,2027,2028]);
  assert.equal(r.samePeriod,false);
  assert.equal(r.years[0].b,undefined);
  assert.equal(r.years[2].a,undefined);
  assert.equal(r.years[0].a.spending,10000);
  assert.ok(Math.abs(r.years[1].a.spending-10000)<.01);
  assert.ok(Math.abs(r.totals[0]-89000/1.21)<.01);
  assert.equal(r.years[1].b.total,50000);
  assert.equal(comparisonReport(a,b,false).totals[0],89000);
});

test('tax comparison counts salary tax once and covers spouse retirement ages', () => {
  const worker = {...zero,currentAge:59, salaryIncome:100000, workingExpenses:1000};
  const single = projectChoice(worker);
  const pair = projectChoice({...zero,mode:'couple',couple:couple(worker,{...zero,retirementAge:61,planThroughAge:61},{workingExpenses:1000})});
  assert.equal(pair.retirementAge,60);
  assert.equal(pair.spouseAge,61);
  const r = comparisonReport(single,pair,false);
  for (const [i,plan] of [single,pair].entries()) {
    const [first,last] = plan.results.yearlyData;
    assert.equal(first.tax,0);
    assert.ok(first.salaryIncomeTax>0);
    assert.equal(r.taxes[i],first.salaryIncomeTax+last.tax);
  }
});

test('invalid, blocked and unfunded projections are distinct', () => {
  assert.ok(projectChoice({...zero,baseExpenses:-1}).issue);
  assert.ok(projectChoice({...zero,currentAge:59,workingBudgetVersion:1}).issue);
  assert.equal(projectChoice({...zero,baseExpenses:20000}).gap,2026);
  assert.equal(projectChoice({...zero,baseExpenses:20000,pensionStartAge:60,pensionIncome:20000}).gap,2026);
  assert.equal(projectChoice({...zero,baseExpenses:20000,pensionStartAge:60,pensionIncome:21000}).gap,null);
});

test('matched markets use the selected return path without changing either plan or allowing flexible cuts', () => {
  const a = {...zero,balance401k:100000,portfolioVolatility:0,planThroughAge:61,baseExpenses:51000,flexibleSpending:true};
  const b = {...a,postReturn:.5};
  const originals = structuredClone([a,b]);
  const cold = pairedMarkets([a,b],0,5);
  const hot = pairedMarkets([a,b],1,5);
  assert.deepEqual(cold[0],cold[1]);
  assert.deepEqual(hot[0],hot[1]);
  assert.equal(cold[0].funded,0);
  assert.equal(hot[0].funded,5);
  assert.deepEqual([a,b],originals);
});

test('matched runs share overlapping returns even when a plan starts later', () => {
  // Two $50k withdrawals from $100k in a qualified Roth. After the first
  // withdrawal the second is affordable only if the 2027 return is nonnegative.
  const first = {...zero,planThroughAge:62,portfolioVolatility:.25,postReturn:.05};
  const later = {...first,projectionStartYear:2027,currentAge:61,balanceRoth:100000,baseExpenses:50000};
  const draw = marketGenerator(first,{seed:721},0);
  const expected = Array.from({length:25},()=>draw(3).marketPath[1].returnRate).filter(r=>r>=0).length;
  const result = pairedMarkets([first,later],0,25);
  assert.ok(expected>0 && expected<25);
  assert.equal(result[1].funded,expected);
  assert.deepEqual(result,pairedMarkets([first,later],0,25));
  assert.deepEqual(pairedMarkets([first,{...later,workingBudgetVersion:1,retirementAge:62}],0,3)[1].unresolved,3);
});

test('assumption differences show percentage units and exclude inactive plans', () => {
  const settings = {...zero,investmentFee:.01,workingExpenses:50000,couple:couple()};
  const changes = baselineChanges(settings,{...settings,investmentFee:.015,workingExpenses:55000,couple:couple({salaryIncome:90000})});
  assert.equal(changes.length,2);
  assert.equal(changes.find(c=>c.path==='investmentFee').after,'1.5%');
  assert.equal(changes.find(c=>c.path==='workingExpenses').after,'$55,000.00');
});

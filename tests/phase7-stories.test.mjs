import test from 'node:test';
import assert from 'node:assert/strict';
import { zero, couple } from './fixtures.mjs';
import { computeShortfallInfo, normalizeInputs, simulatePlan, updatePerson } from '../src/finance/engine.js';
import { retirementBrief, comparisonStory } from '../src/ui/planStories.js';
import { projectChoice, groupReport } from '../src/ui/savedComparison.js';
import { baselineChanges } from '../src/ui/baselineChanges.js';
import { changeGroups, effectDescription, testSetting } from '../src/ui/changeEffects.js';

const funded = {...zero,baseExpenses:3000,balanceCash:50000,planThroughAge:70};
const projected = inputs => ({inputs,results:simulatePlan(inputs)});
function story(inputs) {
  const {results} = projected(inputs);
  return retirementBrief({inputs,results,rows:results.yearlyData,shortfall:computeShortfallInfo(results),real:false});
}

test('the brief uses the displayed dollars and distinguishes a gap from savings left', () => {
  const inputs = {...funded, balanceCash:5000, baseExpenses:10000};
  const {results} = projected(inputs);
  const rows = results.yearlyData.map(row=>({...row,unmetCashFlow:row.unmetCashFlow/2}));
  const shortfall = computeShortfallInfo(results);
  const report = retirementBrief({ inputs, results, rows, shortfall, real:true });
  assert.match(report.text,/\$2,500 in today’s dollars/);
  assert.equal(report.year,2026);
  assert.equal(report.page,'decisions');
  assert.doesNotMatch(report.text,/through 2036/);
  const blocked = retirementBrief({inputs,rows,results:{summary:{calculationValid:false}},shortfall});
  assert.equal(blocked.page,'history');
  assert.doesNotMatch(blocked.text,/\$/);
  assert.equal(story(zero).page,'lifestyle');
});

test('a funded projection refers to the actual first Social Security payment and withdrawal', () => {
  const withIncome = story({...funded, balanceCash:100000, ssIncome:30000, ssAge:67});
  assert.match(withIncome.text,/Social Security in 2033/);
  assert.equal(withIncome.kind,'social');
  assert.equal(withIncome.year,2026);
  const simple = story({...funded,balanceCash:100000});
  assert.match(simple.text,/\$67,000 in future dollars/);
  assert.match(simple.text,/withdraw about \$3,000/);
  assert.equal(simple.stress,'expense');
});

test('the explanation compares the selected plan only and avoids causal claims', () => {
  const a = {...funded,retirementAge:62};
  const b = {...funded,projectionStartYear:2027};
  const c = {...funded,baseExpenses:4000};
  const plans = [a,b,c].map(projectChoice);
  const lines = comparisonStory(plans,groupReport(plans,true,2),2,true).join(' ');
  assert.match(lines,/Plan C, you would retire 2 years earlier/);
  assert.match(lines,/\$1,000 more per year/);
  assert.match(lines,/\$17,000 less.*today’s dollars/);
  assert.doesNotMatch(lines,/Plan B/);
  const mismatch = comparisonStory(plans,groupReport(plans,true,1),1,true).join(' ');
  assert.match(mismatch,/Compare the same years/);
  assert.doesNotMatch(mismatch,/\$/);
});

test('matching ending balances never mask unpaid bills or zero expenses', () => {
  const plans = [{...funded,baseExpenses:10000,balanceCash:110000},
    {...funded,baseExpenses:10000}, {...funded,baseExpenses:0}].map(projectChoice);
  const report = groupReport(plans,false);
  const text = comparisonStory(plans,report,1,false).join(' ');
  assert.match(text,/Plan B first falls short in 2031/);
  assert.match(text,/same amount/);
  const missing = comparisonStory(plans,groupReport(plans,false,2),2,false).join(' ');
  assert.match(missing,/Add retirement spending to Plan C/);
  assert.doesNotMatch(missing,/would leave|cover your expenses/);
});

test('one change can be tested and reversed while keeping all other edits', () => {
  const source = projected(funded);
  const edited = {...funded,baseExpenses:4000,balanceCash:60000};
  const before = structuredClone({source,edited});
  const groups = changeGroups(baselineChanges(funded,edited));
  const group = groups.find(group=>group.fields.includes('baseExpenses'));
  const result = testSetting(source,edited,group);
  assert.match(result.effect,/\$11,000 less in future dollars/);
  assert.deepEqual(result.undo,{...edited,baseExpenses:3000});
  assert.deepEqual({source,edited},before);
  const shorter = projected({...funded,planThroughAge:65});
  assert.match(effectDescription(source.results,shorter.results),/dates differ/);
});

test('changing households prevents partial transfers and a spouse edit stays with its owner', () => {
  const plan = normalizeInputs({...funded,mode:'couple',couple:couple(funded,funded,{...funded,balanceCash:110000})});
  const edited = structuredClone(plan);
  edited.couple.spouse.retirementAge = 62;
  edited.couple.shared.baseExpenses = 5000;
  const groups = changeGroups(baselineChanges(plan,edited));
  const group = groups.find(group => group.owner==='spouse');
  const result = testSetting(projected(plan),edited,group);
  assert.equal(result.undo.couple.spouse.retirementAge,60);
  assert.equal(result.undo.couple.shared.baseExpenses,5000);
  assert.deepEqual(result.undo.couple.primary,plan.couple.primary);
  assert.deepEqual(changeGroups(baselineChanges(plan,funded)),[]);
  assert.match(story(plan).text,/spouse/);
  assert.doesNotMatch(story(plan).text,/Primary/);
  edited.couple.primary.name='Morgan';
  edited.couple.spouse.name='Taylor';
  assert.match(story(edited).text,/Morgan retiring at 60 and Taylor retiring at 62/);
});

test('automatic ages and linked salary metadata survive individual undo', () => {
  const plan = updatePerson({...funded, rmdOverride:false, salaryConfirmed:false},{});
  const edited = updatePerson(plan,{currentAge:65,salaryIncome:80000});
  const groups = changeGroups(baselineChanges(plan,edited));
  const age = groups.find(group=>group.fields.includes('currentAge'));
  const resetAge = testSetting(projected(plan),edited,age);
  assert.equal(resetAge.undo.rmdStartAge,plan.rmdStartAge);
  assert.equal(resetAge.undo.salaryIncome,80000);
  const pay = groups.find(group=>group.fields.includes('salaryIncome'));
  const resetPay = testSetting(projected(plan),edited,pay);
  assert.equal(resetPay.undo.salaryConfirmed,false);
  assert.equal(resetPay.undo.currentAge,65);
});

test('linked rows can be reverted together while private account and beneficiary details are protected', () => {
  const plan = {...funded,accountList:{ balanceCash:[{name:'private',institution:'',amount:50000}]}};
  const edited = {...plan, balanceCash:60000, rothSchedule:{name:'custom',amounts:{60:2000,61:0}},
    accountList:{ balanceCash:[{name:'changed',institution:'',amount:60000}]}};
  const groups = changeGroups(baselineChanges(plan,edited));
  assert.equal(groups.length,2);
  const schedule = groups.find(group => group.fields.includes('rothSchedule'));
  const reverted = testSetting(projected(plan),edited,schedule);
  assert.equal(Object.hasOwn(reverted.undo,'rothSchedule'),false);
  const total = testSetting(projected(plan),edited,groups.find(group => group.fields.includes('balanceCash')));
  assert.equal(total.checkAccounts,true);
  assert.deepEqual(total.undo.accountList,plan.accountList);
  assert.notEqual(total.undo.accountList.balanceCash,plan.accountList.balanceCash);
  assert.equal(edited.accountList.balanceCash[0].amount,60000);
  assert.equal(total.undo.balanceCash,50000);
  assert.doesNotMatch(JSON.stringify(groups),/private|changed/);
  assert.deepEqual(changeGroups([{path:'couple.__proto__.field'},{path:'__proto__.field'},{path:'constructor.prototype.hi'}]),[]);
});

test('an invalid individual undo is refused without mutating the plan', () => {
  const plan = {...funded,retirementAge:65};
  const edited = {...plan,retirementAge:61,planThroughAge:62};
  const group = changeGroups(baselineChanges(plan,edited)).find(group=>group.fields.includes('retirementAge'));
  const result = testSetting(projected(plan),edited,group);
  assert.equal(result.undo,undefined);
  assert.match(result.issue,/check the related entries/);
  assert.equal(edited.retirementAge,61);
});

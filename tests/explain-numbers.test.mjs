import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeInputs, simulatePlan, DEFAULT_INPUTS } from '../src/finance/engine.js';
import { defaultTopic, explainNumbers, milestones, preferredYear, topics } from '../src/ui/explainNumbers.js';
import { PAGE_TITLES } from '../src/ui/navigation.js';
import { zero, couple } from './fixtures.mjs';

const project = source => {
  const inputs=normalizeInputs(source);
  return {inputs,results:simulatePlan(inputs,{explainFunding:true})};
};
const amount=n=>'$'+Math.round(n).toLocaleString('en-US');
const value=(report,name)=>report.steps.find(([title])=>title===name)[1];

test('Topics resolve actual years, preserve a selected year and link to planner pages without mutating the plan',()=>{
  const props=project(DEFAULT_INPUTS);
  const original=structuredClone(props);
  const dates=milestones(props.results);
  assert.equal(defaultTopic('healthReport'),'health');
  assert.equal(defaultTopic('risk'),'market');
  assert.equal(preferredYear(props.results,'social'),dates.social);
  assert.equal(preferredYear(props.results,'cash'),dates.gap);
  assert.equal(preferredYear(props.results,'cash',dates.final),dates.final);
  assert.equal(preferredYear(props.results,'rate',dates.final),dates.retirement);
  assert.equal(preferredYear(props.results,'tax',1200),dates.retirement);
  for (const topic of Object.keys(topics)) {
    const report=explainNumbers(props,topic);
    assert.doesNotMatch(JSON.stringify(report),/NaN|Infinity|undefined/);
    assert.ok(report.action.route.tab==='history' || PAGE_TITLES[report.action.route.tab]);
  }
  assert.deepEqual(props,original);
});

test('Today’s dollars use opening prices for flows and closing prices for balances',()=>{
  const props={...project({...zero,planThroughAge:62,balanceCash:250000,inflation:.1,baseExpenses:20000,healthcarePre65:2500}),real:true};
  const [first,second]=props.results.yearlyData;
  const savings=explainNumbers(props,'savings',second.year);
  assert.equal(savings.value,amount(second.total/1.21));
  assert.equal(value(savings,'Cash'),amount(second.cash/1.21));
  assert.equal(explainNumbers(props,'health',second.year).value,'$2,500');
  const cash=explainNumbers(props,'cash',second.year);
  assert.equal(cash.value,amount((second.spending+second.tax)/1.1));
  assert.equal(value(cash,'Account withdrawals'),'$22,500');
  const rate=explainNumbers(props,'rate',second.year);
  assert.equal(rate.value,'9.0%');
  assert.equal(rate.year,first.year);
  assert.equal(rate.steps[1][1],'$250,000');
});

test('Amount still needed and zero opening assets are distinguished from unavailable data',()=>{
  const props=project({...zero,baseExpenses:12000,balanceCash:3000});
  assert.equal(value(explainNumbers(props,'cash'),'Amount still needed'),'$9,000');
  assert.equal(explainNumbers(project(zero),'rate').value,'Unavailable');
  const blocked={inputs:props.inputs,results:{yearlyData:[],summary:{calculationValid:false}}};
  assert.equal(explainNumbers(blocked,'cash').action.route.tab,'history');
  assert.deepEqual(explainNumbers(blocked,'health').steps,[]);
});

test('Working-year tax explanation includes salary tax once and separates payroll tax',()=>{
  const props=project({...DEFAULT_INPUTS,salaryIncome:90000,workingExpenses:20000});
  const row=props.results.yearlyData[0];
  const report=explainNumbers(props,'tax',row.year);
  assert.ok(row.fullYearTax>row.tax);
  assert.equal(report.value,amount(row.fullYearTax+row.ficaTax));
  assert.equal(value(report,'Salary tax already included'),amount(row.salaryIncomeTax));
  const cash=explainNumbers(props,'cash',row.year);
  assert.equal(cash.value,amount(row.spending+row.tax));
});

test('Social Security uses the actual benefits paid for each spouse, including partial years',()=>{
  const person={currentAge:67,retirementAge:67,ssAge:67,ssIncome:30000,planThroughAge:70};
  const props=project({mode:'couple',couple:couple(person,{...person,ssIncome:14000,ssBirthMonth:6},{...zero,baseExpenses:35000})});
  const row=props.results.yearlyData[0];
  const report=explainNumbers(props,'social',row.year);
  assert.equal(report.value,amount(row.ss));
  assert.equal(value(report,'Primary · Paid in '+row.year+' (ages 67 / 67)'),amount(row.ownerDetails.primary.ss));
  assert.equal(value(report,'Spouse · Paid in '+row.year+' (ages 67 / 67)'),amount(row.ownerDetails.spouse.ss));
  assert.equal(report.action.route.page,'income');
});

test('A Roth transfer counts toward the Roth balance without funding spending',()=>{
  const props=project({...zero,planThroughAge:64,balance401k:200000,balanceCash:50000,
    conversionBridge:12000,conversionMid:12000,conversionFinal:12000});
  const report=explainNumbers(props,'roth',2027);
  assert.equal(report.value,'$12,000');
  assert.match(report.detail,/\$60,000 in future dollars/);
  assert.equal(value(report,'Closing Roth balance'),'$24,000');
  assert.equal(value(explainNumbers(props,'cash',2027),'Account withdrawals'),'$0');
});

test('Market explanation preserves unfinished tests and uses the correct spending rule',()=>{
  const props=project({...zero,baseExpenses:12000,balanceCash:90000,flexibleSpending:true});
  const market={numSims:100,invalidRunCount:5,flexible:{lower:.75,upper:.8},fixed:{lower:.65,upper:.70}};
  assert.equal(explainNumbers(props,'market').value,'Unavailable');
  const report=explainNumbers({...props,mcResults:market},'market');
  assert.equal(report.value,'75.0%–80.0%');
  assert.equal(value(report,'Had a shortfall'),20);
  assert.equal(value(report,'Unfinished tests'),5);
  assert.equal(explainNumbers({...props,mcResults:market,inputs:{...props.inputs,flexibleSpending:false}},'market').value,'65.0%–70.0%');
  assert.equal(explainNumbers({...props,mcResults:{...market,invalidRunCount:100}},'market').value,'Unavailable');
});

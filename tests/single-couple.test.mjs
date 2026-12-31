import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeInputs, simulatePlan } from '../src/finance/engine.js';
import { couple, zero } from './fixtures.mjs';

// The engine has one projection for a person and another for a couple. A couple
// whose second person brings nothing must match one person who files jointly.
// This catches a rule changed in only one of them. It says nothing about
// whether the shared rule is right. Inherited accounts follow the owner in a
// couple and the plan in a single projection, so they are left out.
const base={projectionStartYear:2026,currentAge:60,retirementAge:60,planThroughAge:85,ssAge:67,
  inflation:.025,preReturn:.05,postReturn:.05,cashReturn:.03,baseExpenses:80000};
const household=['balanceCash','balanceTaxable','workingExpenses','preReturn','postReturn','cashReturn','inflation','projectionStartYear','baseExpenses'];
const plans={
  'a 401(k), brokerage account and cash':{balance401k:1500000,balanceTaxable:300000,balanceCash:50000,ssIncome:30000},
  'Roth conversions':{balance401k:900000,balanceRoth:400000,rothBasis:100000,rothFirstContributionYear:2010,ssIncome:30000,
    conversionBridge:0,conversionMid:40000,conversionFinal:20000},
  'a pension and an IRA':{balance401k:500000,balanceTradIra:500000,pensionIncome:40000,pensionStartAge:62,ssIncome:36000},
  'required withdrawals':{currentAge:74,retirementAge:74,balance401k:2000000,balanceTradIra:800000,ssAge:70,ssIncome:40000},
  'part-time work':{balance401k:1200000,partTimeIncome:30000,partTimeYears:4,ssIncome:30000,balanceTaxable:200000},
  'years still working':{currentAge:52,salaryIncome:150000,contrib401k:20000,contribMatch:6000,balance401k:900000,ssIncome:36000,workingExpenses:60000},
  'HSA payments':{balanceHsa:80000,hsaQualifiedExpenses:6000,healthcarePre65:12000,healthcarePost65:8000,balance401k:1500000,ssIncome:30000},
};

for (const [name,extra] of Object.entries(plans)) test('one person and a couple agree on '+name,()=>{
  const plan={...base,...extra};
  const split=keep=>Object.fromEntries(Object.entries(plan).filter(([key])=>household.includes(key)===keep));
  const {currentAge,retirementAge,planThroughAge,ssAge}=plan;
  const one=simulatePlan(normalizeInputs({...zero,...plan,filingStatus:'mfj',householdSize:2}));
  const two=simulatePlan(normalizeInputs({mode:'couple',couple:couple(split(false),
    {currentAge,retirementAge,planThroughAge,ssAge,ssIncludesSpousal:true},{...split(true),planThroughAge})}));
  assert.ok(one.yearlyData.length>10);
  assert.ok(one.summary.totalTaxesPaid>0);
  assert.equal(one.yearlyData.length,two.yearlyData.length);
  one.yearlyData.forEach((row,i)=>{
    for (const key of ['total','cash','taxable','spending','ss','pension','tax','magi','conversion','rmdAmount','medicalCost'])
      assert.ok(Math.abs((row[key] || 0)-(two.yearlyData[i][key] || 0))<=2,`${row.year} ${key}: ${row[key]} and ${two.yearlyData[i][key]}`);
  });
});

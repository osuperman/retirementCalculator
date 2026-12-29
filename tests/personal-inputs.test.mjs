import test from 'node:test';
import assert from 'node:assert/strict';
import {PERSONAL_DEFAULTS,SAMPLE_INPUTS,normalizeInputs,parseSettingsText,simulatePlan} from '../src/finance/engine.js';
import {accountGroups,applyAccountList} from '../src/finance/accountList.js';
import {inputError,storedInputError} from '../src/finance/inputValidation.js';
import {previewMode} from '../src/ui/householdSetup.js';
import {startPlan} from '../src/ui/startPlan.js';
import {stressOptions,stressedPlan} from '../src/ui/stressModel.js';
import {sweepOptions} from '../src/ui/stressAnalysis.js';
import {scenarioSnapshot} from '../src/ui/scenarioLibrary.js';

const ages={currentAge:50,retirementAge:52,planThroughAge:90};
const other={...ages,currentAge:44};
const amounts=`balanceCash balanceTaxable balance401k balanceRoth401k balanceTradIra balanceRoth balanceHsa
  balanceInherited inheritedBasis inheritedPartialWithdrawalMinimum rothBasis tradIraBasis roth401kBasis
  contrib401k contribMatch contribHsa contribRothIra contribTradIra contribTaxable
  salaryIncome partTimeIncome priorEmployerWages ssIncome pensionIncome survivorSsAnnual
  workingExpenses workingContribution baseExpenses survivorBaseExpenses healthcarePre65 healthcarePost65
  hsaQualifiedExpenses hsaQualifiedPremiums acaAnnualPremium acaBenchmarkPremium cashReserveFloor
  homeInsurance homeSchoolTax homePropertyTax homeFees homeRepairs mortgageBalance monthlyRent netProceeds
  creditCardDebt debtAnnualPayment inheritanceAmount careCost expenseAmount annualQcd spouseQcd withholding
  conversionBridge conversionMid conversionFinal seppAccountAmount seppAnnualPayment seppRecaptureTax seppRecaptureInterest`.split(/\s+/);

function blank(section,except=[]) {
  for (const key of amounts) if (!except.includes(key)) assert.equal(section[key]??0,0,key);
}

test('only the explicit sample supplies dollar amounts, including inactive household sections',()=>{
  blank(PERSONAL_DEFAULTS);
  const single=startPlan(ages);
  for (const plan of [single,startPlan(ages,other),previewMode(single,'couple').next,normalizeInputs({})]) {
    for (const section of [plan,...Object.values(plan.couple)]) blank(section);
    assert.equal(simulatePlan(plan).summary.currentTotal,0);
  }
  const example=normalizeInputs(SAMPLE_INPUTS);
  assert.equal(example.balanceCash,25000);
  assert.equal(simulatePlan(example).summary.currentTotal,450000);
  assert.equal(example.baseExpenses,60000);
  assert.equal(scenarioSnapshot('Example',example,true).fromSample,true);
  assert.ok(!scenarioSnapshot('My plan',single).fromSample);
});

test('partial JSON, backup and saved plans preserve only supplied figures',()=>{
  const raw={...ages,balanceCash:250000.03};
  const backup={activeScenarioId:'mine',scenarios:[{id:'example',inputs:SAMPLE_INPUTS},{id:'mine',inputs:raw}]};
  for (const plan of [normalizeInputs(raw),...([raw,backup].map(obj=>parseSettingsText(JSON.stringify(obj),SAMPLE_INPUTS).updates))]) {
    assert.equal(plan.balanceCash,raw.balanceCash);
    blank(plan,['balanceCash']);
    Object.values(plan.couple).forEach(section=>blank(section));
  }
  const two={mode:'couple',couple:{primary:ages,spouse:{...other,ssIncome:19000},shared:{baseExpenses:58000}}};
  const restored=parseSettingsText(JSON.stringify(two)).updates;
  blank(restored);
  blank(restored.couple.primary);
  blank(restored.couple.spouse,['ssIncome']);
  blank(restored.couple.shared,['baseExpenses']);
  assert.equal(restored.couple.shared.baseExpenses,58000);
  assert.equal(restored.couple.spouse.ssIncome,19000);
});

const funded={name:'Account 1',institution:'TEST',amount:30000};
const empty={name:'Account 2',institution:'',amount:0};
test('a funded workplace Roth and an old empty row restore as one account and count once',()=>{
  const accountList={balanceRoth401k:[funded,empty]};
  for (const raw of [{accountList},{balanceRoth401k:30000,accountList}]) {
    const plan=normalizeInputs({...ages,...raw});
    assert.deepEqual(plan.accountList.balanceRoth401k,[funded]);
    assert.equal(plan.balanceRoth401k,30000);
    assert.equal(accountGroups(plan)[0].total,30000);
    assert.equal(simulatePlan(plan).summary.currentTotal,30000);
    assert.equal(accountList.balanceRoth401k.length,2);
    const listed=applyAccountList(plan,'individual','balanceRoth401k',[funded,{...empty,name:'Other employer'}]);
    assert.equal(normalizeInputs(listed).accountList.balanceRoth401k.length,2);
  }
  assert.throws(()=>applyAccountList(startPlan(ages),'individual','balanceCash',
    [{...funded,name:'Joint savings'},{...funded,name:'Joint-SAVINGS',institution:' test '}]),/distinct/);
});

test('both spouses and shared accounts recover missing totals, and conflicting totals require a choice',()=>{
  const raw=startPlan(ages,other);
  for (const [owner,field] of [['primary','balance401k'],['spouse','balanceRoth401k'],['shared','balanceCash']]) {
    const section=raw.couple[owner];
    section.accountList={[field]:[funded,empty]};
    delete section[field];
  }
  const plan=normalizeInputs(raw);
  assert.equal(inputError(plan),null);
  assert.equal(simulatePlan(plan).summary.currentTotal,90000);
  plan.couple.spouse.balanceRoth401k=40000;
  assert.equal(storedInputError(plan),null);
  assert.match(inputError(plan),/differs/);
  assert.equal(simulatePlan(plan).summary.calculationValid,false);
  const fixed=applyAccountList(plan,'spouse','balanceRoth401k',[funded]);
  assert.equal(simulatePlan(fixed).summary.currentTotal,90000);
});

test('stress tests require personal dollar amounts for both single events and ranges',()=>{
  for (const plan of [startPlan(ages), startPlan(ages,other)]) {
    for (const id of ['care','expense']) {
      const choice=stressOptions(plan).find(test=>test.id===id);
      assert.equal(choice.fields[0].value,'');
      const range=sweepOptions(plan).find(test=>test.id===id);
      assert.equal(range.low,'');
      assert.equal(range.high,'');
      assert.throws(()=>stressedPlan(plan,[id]),/Check/);
    }
  }
});

test('duplicate stored accounts can be repaired without locking the library or counting them',()=>{
  const rows=[funded,{...funded},{...funded}];
  let plan=normalizeInputs({...ages,balanceRoth401k:90000,accountList:{balanceRoth401k:rows}});
  for (const count of [3,2]) {
    assert.equal(storedInputError(plan),null);
    assert.match(inputError(plan),/distinct/);
    assert.equal(simulatePlan(plan).summary.calculationValid,false);
    plan=applyAccountList(plan,'individual','balanceRoth401k',plan.accountList.balanceRoth401k.slice(1));
    assert.equal(plan.accountList.balanceRoth401k.length,count-1);
  }
  assert.equal(simulatePlan(plan).summary.currentTotal,30000);
});

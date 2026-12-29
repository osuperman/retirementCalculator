import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate, simulateCouple, simulatePlan, doWithdrawalWaterfall, doCoupleWithdrawalWaterfall, fmtMoneyFull} from '../src/finance/engine.js';
import {fundingOrder} from '../src/finance/fundingTrace.js';
import {buildFundingExplanation, withdrawalSummary} from '../src/ui/fundingModel.js';
import {zero,couple} from './fixtures.mjs';
import {fundingCases} from './funding-fixtures.mjs';

const near = (actual,expected,tolerance=1) => assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} != ${expected}`);
const explain = input => simulate(input,{explainFunding:true}).yearlyData[0];
const account = (row,key) => buildFundingExplanation(row).accounts.find(a=>a.key===key);

test('the amount needed before a cash withdrawal is distinct from the final shortfall',()=>{
  const plan={...zero,balanceCash:125000,baseExpenses:75000,cashStrategy:'cashFirst'};
  const row=explain(plan);
  const cash=account(row,'cash');
  assert.equal(cash.remainingBefore,75000);
  assert.equal(cash.available-cash.used,50000);
  assert.equal(row.unmetCashFlow,0);
  assert.match(withdrawalSummary(cash,fmtMoneyFull,true),/withdraw \$75,000 from Cash to cover the rest/);
  assert.doesNotMatch(withdrawalSummary(cash,fmtMoneyFull,false),/cover the rest/);
  assert.equal(cash.reasons.join(' '),'Cash is the first available account in your withdrawal order.');

  const short=explain({...plan,balanceCash:40000});
  assert.equal(buildFundingExplanation(short).shortfall,35000);
  assert.match(withdrawalSummary(account(short,'cash'),fmtMoneyFull,false),/\$75,000 needed, \$40,000 would come from Cash/);

  const split=explain({...plan,balanceCash:40000,balanceRoth:100000});
  assert.equal(split.unmetCashFlow,0);
  assert.doesNotMatch(withdrawalSummary(account(split,'cash'),fmtMoneyFull,true),/cover the rest/);
  assert.match(account(split,'roth').reasons.join(' '),/uses Roth IRA after Cash/);
});

test('an additional withdrawal excludes what the required distribution already covered',()=>{
  const row=explain({...zero,currentAge:75,retirementAge:75,planThroughAge:75,
    balance401k:200000,baseExpenses:60000});
  const plan=account(row,'k401');
  assert.ok(plan.mandatoryUsed>0);
  near(plan.additional,plan.remainingBefore,.01);
  assert.ok(withdrawalSummary(plan,fmtMoneyFull,true).includes('an additional '+fmtMoneyFull(plan.additional)));
});

test('explanations leave all financial outputs unchanged and reconcile funding without duplicate withdrawals',()=>{
  for (const [name,input] of fundingCases) {
    const before=simulatePlan(input);
    const withTrace=simulatePlan(input,{explainFunding:true});
    for (const row of withTrace.yearlyData) {
      if (row.phase !== 'accumulation') {
        const model=buildFundingExplanation(row);
        assert.ok(model, name);
        near(model.reconciliation,0,1);
        near(model.withdrawn,row.grossWithdrawal,1);
        for (const a of model.accounts) {
          assert.ok(a.mandatoryUsed<=a.used);
          assert.doesNotMatch(a.reasons.join(' '),/remaining gap|this account|this decision|this is the first/i);
        }
      }
      delete row.fundingTrace;
    }
    assert.deepEqual(withTrace,before,name);
  }
});

test('stated sequential order matches actual engine draws at every account boundary',()=>{
  const state={bCash:100,bTaxable:100,bInherited:100,b401k:100,bTradIra:100,bRoth:100};
  const keys={cash:'wCash',taxable:'wTaxable',inherited:'wInherited',k401:'w401k',ira:'wIra',roth:'wRoth'};
  const coupleState={cash:100,taxable:100,primary401k:100,spouse401k:100,primaryTradIra:100,spouseTradIra:100,primaryRoth:100,spouseRoth:100};
  for(const strategy of ['cashFirst','preserveReserve','cashLast']) for(const preSs of [true,false]) {
    for(const isCouple of [false,true]) {
      const {main,roth}=fundingOrder(strategy,preSs,isCouple);
      const order=[...main,...roth];
      order.forEach((key,index)=>{
        const actual=isCouple
          ? doCoupleWithdrawalWaterfall(index*100+50,coupleState,preSs,{primary:0,spouse:0},{strategy})
          : doWithdrawalWaterfall(index*100+50,state,preSs,{strategy});
        near(actual[isCouple ? key : keys[key]],50,.00001);
        order.slice(index+1).forEach(later=>near(actual[isCouple ? later : keys[later]],0,.00001));
      });
    }
  }
});

test('proportional explanation reflects the remaining balances after required distributions',()=>{
  const row=explain({...zero,currentAge:75,retirementAge:75,planThroughAge:75,balanceCash:100000,
    balance401k:200000,balanceTradIra:100000,baseExpenses:60000,cashStrategy:'proportional'});
  const model=buildFundingExplanation(row);
  const cash=account(row,'cash'),plan=account(row,'k401'),ira=account(row,'ira');
  near(plan.required,200000/24.6,.0001);
  near(ira.required,100000/24.6,.0001);
  near(cash.additional/cash.available,plan.additional/(plan.available-plan.required),.00001);
  assert.match(plan.reasons.join(' '),/share withdrawn from Pre-tax 401\(k\) and similar plans.*available balance after required distributions/);
  assert.equal(withdrawalSummary(plan,fmtMoneyFull,true),'');
  assert.ok(model.gap>0);
});

test('Social Security transitions use the exact individual and household triggers',()=>{
  const individual=explain({...zero,currentAge:67,retirementAge:67,planThroughAge:67,ssAge:67,ssIncome:0});
  assert.equal(individual.fundingTrace.preSs,true); // Positive income is required in both modes.
  assert.equal(explain({...zero,currentAge:67,retirementAge:67,planThroughAge:67,ssAge:67,ssIncome:10000}).fundingTrace.preSs,false);
  const household=simulateCouple(couple({currentAge:67,retirementAge:67,planThroughAge:67,ssIncome:0},{}),{explainFunding:true}).yearlyData[0];
  assert.equal(household.fundingTrace.preSs,true); // Positive household benefit is required.
});

test('inherited final payout is identified as required, with surplus saved rather than spent',()=>{
  const input=fundingCases.find(([name])=>name==='inherited deadline')[1];
  const row=explain(input),model=buildFundingExplanation(row);
  assert.equal(row.inheritedFinalDistributionRequired,true);
  near(account(row,'inherited').mandatoryUsed,300000,.001);
  assert.match(account(row,'inherited').reasons.join(' '),/Final inherited-account payout is due in 2026/);
  assert.ok(model.surplus>100000);
  near(model.gap,0,.001);
});

test('reserve floor, last-resort access and ignored reserve have distinct reasons',()=>{
  const base={...zero,balanceCash:100000,cashReserveFloor:100000,baseExpenses:20000};
  const protectedRow=explain({...base,cashStrategy:'preserveReserve'});
  near(protectedRow.unmetCashFlow,20000);
  assert.match(account(protectedRow,'cash').reasons.join(' '),/protected reserve/);
  const override=explain({...base,cashStrategy:'preserveReserve',allowReserveAsLastResort:true});
  near(override.reserveUsed,20000);
  assert.match(account(override,'cash').reasons.join(' '),/last-resort/);
  const rothFirst=explain({...base,cashStrategy:'preserveReserve',allowReserveAsLastResort:true,balanceRoth:5000});
  assert.ok(rothFirst.reserveUsed>0);
  assert.match(account(rothFirst,'roth').reasons.join(' '),/Roth IRA is the first available account/);
  const ignored=explain({...base,cashStrategy:'cashFirst'});
  near(ignored.fundingTrace.reserve,0);
  near(ignored.fundingTrace.configuredReserve,100000);
  near(ignored.unmetCashFlow,0);
});

test('SEPP, eligible HSA, and taxable HSA are counted once and distinguished from ordinary IRA draws',()=>{
  const sepp=explain({...zero,currentAge:50,retirementAge:50,planThroughAge:50,balanceTradIra:1000000,baseExpenses:120000,
    useSepp:true,seppAccountAmount:1000000,seppStartDate:'2026-01-01',birthDate:'1976-01-01',seppRate:.05});
  const model=buildFundingExplanation(sepp);
  near(model.scheduled,sepp.seppIncome);
  near(account(sepp,'ira').used,0);
  near(model.withdrawn,sepp.fromIra);
  const hsa=explain({...zero,currentAge:65,retirementAge:65,planThroughAge:65,balanceHsa:100000,
    healthcarePost65:10000,hsaQualifiedExpenses:10000,baseExpenses:20000});
  near(account(hsa,'medicalHsa').used,10000);
  assert.ok(account(hsa,'taxableHsa').used>=20000);
  near(buildFundingExplanation(hsa).withdrawn,hsa.hsaWithdrawal);
});

test('still-working spouse plan is unavailable, while names and owner amounts are retained',()=>{
  const row=simulateCouple(couple({currentAge:65,retirementAge:65,planThroughAge:65,balance401k:200000,name:'Alex'},
    {currentAge:60,retirementAge:65,planThroughAge:60,balance401k:400000,name:'Alex'},
    {baseExpenses:50000}),{explainFunding:true}).yearlyData[0];
  const spouse=account(row,'spouse401k');
  near(spouse.available,0);
  near(spouse.used,0);
  assert.match(spouse.reasons.join(' '),/Spouse \(Alex\).*still working/);
  assert.match(spouse.label,/Spouse \(Alex\)/);
  const primary=account(row,'primary401k');
  assert.match(primary.label,/Primary \(Alex\)/);
  assert.ok(primary.reasons.join(' ').includes(primary.label));
  assert.ok(withdrawalSummary(primary,fmtMoneyFull,true).includes(primary.label));
});

test('conversion allocations affect available balances without becoming spendable income',()=>{
  const row=explain(fundingCases.find(([name])=>name==='conversion access')[1]);
  near(account(row,'k401').available,0);
  near(account(row,'roth').available,200000);
  near(buildFundingExplanation(row).incomeTotal,0);
  near(buildFundingExplanation(row).withdrawn,row.grossWithdrawal);
});

test('explanation is pure and preserves calculation failure and absent-trace states',()=>{
  const row=explain({...zero,balanceCash:50000,baseExpenses:10000});
  row.calculationValid=false;
  const copy=structuredClone(row);
  assert.equal(buildFundingExplanation(row).provisional,true);
  assert.deepEqual(row,copy);
  assert.equal(buildFundingExplanation({phase:'accumulation'}),null);
});

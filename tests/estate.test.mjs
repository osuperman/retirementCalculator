import assert from 'node:assert/strict';
import test from 'node:test';
import { zero, couple } from './fixtures.mjs';
import { normalizeInputs, simulatePlan } from '../src/finance/engine.js';
import { estateDefaults, estateError, estateReport, setEstate } from '../src/finance/estate.js';
import { inputError } from '../src/finance/inputValidation.js';
import { previewMode } from '../src/ui/householdSetup.js';

const legacy={...estateDefaults(),target:100000,exitRate:25,costs:1000,
  charity:5000,feeRate:2,shock:20,beneficiaries:[{label:'A',percent:60},{label:'B',percent:30}]};
const synthetic={
  summary:{calculationValid:true,depleted:false},
  yearlyData:[{year:2026,age:65,total:200000,cash:50000,k401:50000,tradIra:50000,iraBasis:10000,
    inherited:20000,inheritedBasisEnd:10000,taxable:20000,roth:10000,hsa:0}],
};
const calculate=(inputs,settings=legacy)=> {
  const plan=setEstate(inputs,settings);
  return estateReport(plan,simulatePlan(plan));
};

test('Unconfigured projections remain usable and estate settings do not alter existing cash flows',()=>{
  const single={...zero,planThroughAge:67,balanceCash:320000,balanceTradIra:100000,baseExpenses:18000};
  const joint={mode:'couple',couple:couple({planThroughAge:67},{planThroughAge:65},single)};
  for (const source of [single,joint]) {
    const old=structuredClone(source);
    assert.equal(estateReport(source,simulatePlan(source)).configured,false);
    const changed=setEstate(source,legacy);
    assert.deepEqual(simulatePlan(changed,{explainFunding:true}),simulatePlan(source,{explainFunding:true}));
    assert.deepEqual(source,old);
    assert.deepEqual(setEstate(changed,null),source);
    assert.deepEqual(JSON.parse(JSON.stringify(changed)),changed);
  }
});

test('Deferred tax recognizes IRA and inherited basis before applying fees, gifts and beneficiary shares',()=>{
  const {last}=estateReport(setEstate(zero,legacy),synthetic);
  assert.equal(last.deferredTax,25000);
  assert.equal(last.costs,4500);
  assert.equal(last.net,170500);
  assert.equal(last.available,165500);
  assert.equal(last.margin,65500);
  assert.equal(last.goalsMet,true);
  assert.deepEqual(last.allocations.map(a=>a.amount),[99300,49650]);
  assert.equal(last.unallocated,16550);
  // After the loss, cash is unchanged and deferred amounts sum to 40k+30k+6k.
  assert.equal(last.downside,(170000-19000)*.98-1000-5000);
});

test('Amounts use closing prices, growth, and the same year for goals and gifts',()=>{
  const plan=setEstate({...zero,balanceCash:110000,inflation:.1},{...legacy,homeValue:100000,homeGrowth:10});
  const projection=simulatePlan(plan);
  const nominal=estateReport(plan,projection,false).last;
  const today=estateReport(plan,projection,true).last;
  for (const key of ['portfolio','target','charity','costs','net','homeEquity','available','margin','unallocated','downside'])
    assert.ok(Math.abs(nominal[key]-today[key]*1.1)<.001,key);
  assert.equal(today.homeEquity,100000);
  assert.equal(today.charity,5000);
  assert.equal(today.target,100000);
});

test('Primary and additional homes move into cash once on sale, and amortizing debts are deducted once',()=>{
  const data={properties:[{name:'Rental',startYear:null,balance:24000,months:24,apr:0,value:100000,
    annualCosts:0,annualRent:0,growth:0,saleYear:2027,saleCostRate:0}],
    debts:[{name:'Loan',startYear:null,balance:20000,months:24,apr:0}]};
  const shared={...zero,planThroughAge:61,mortgageBalance:12000,mortgageMonths:24,mortgageApr:0,
    balanceCash:100000,netProceeds:44000,saleYear:2027,propertyDebt:data};
  for (const plan of [shared,{mode:'couple',couple:couple({planThroughAge:61},{planThroughAge:61},shared)}]) {
    const [before,after]=calculate(plan,{...estateDefaults(),homeValue:50000}).rows;
    assert.deepEqual([before.portfolio,before.homeEquity,before.otherEquity,before.otherDebt],[72000,44000,88000,10000]);
    assert.deepEqual([after.portfolio,after.homeEquity,after.otherEquity,after.otherDebt],[194000,0,0,0]);
    assert.equal(before.net,194000);
    assert.equal(after.net,194000);
  }
});

test('Distributions stop at zero, cap gifts, report deficits and never count an unfunded plan as success',()=>{
  const small=calculate({...zero,balanceCash:2000},{...legacy,feeRate:0,target:0}).last;
  assert.equal(small.charity,1000);
  assert.equal(small.available,0);
  assert.equal(small.goalsMet,false);
  assert.equal(small.allocations[0].amount,0);
  const deficit=calculate(zero).last;
  assert.equal(deficit.net,-1000);
  assert.equal(deficit.available,0);
  const unpaid=calculate({...zero,baseExpenses:20000},{...legacy,homeValue:500000}).last;
  assert.ok(unpaid.available>unpaid.target);
  assert.equal(unpaid.funded,false);
  assert.equal(unpaid.goalsMet,false);
});

test('A named estate plan survives normalization and initial transfer without linking individual and shared settings',()=>{
  const single=normalizeInputs(setEstate(zero,legacy));
  const joint=previewMode(single,'couple').next;
  assert.deepEqual(joint.couple.shared.estatePlan,legacy);
  assert.notEqual(joint.couple.shared.estatePlan.beneficiaries,single.estatePlan.beneficiaries);
  const adjusted=setEstate(joint,{...legacy,target:9999});
  assert.equal(adjusted.couple.shared.estatePlan.target,9999);
  assert.equal(adjusted.estatePlan.target,100000);
});

test('Malformed estate imports, duplicates and shares above 100% are rejected',()=>{
  assert.equal(estateError(legacy),null);
  assert.equal(estateError(undefined),null);
  for (const invalid of [{exitRate:110},{shock:-1},{costs:'500'},{homeGrowth:Infinity},{target:NaN},{beneficiaries:[null]},
    {beneficiaries:[{label:' A ',percent:50},{label:'a',percent:40}]},
    {beneficiaries:[{label:'A',percent:70},{label:'B',percent:31}]}]) {
    const bad={...legacy,...invalid};
    assert.ok(estateError(bad));
    assert.ok(inputError({...zero,estatePlan:bad}));
    assert.ok(inputError({couple:{shared:{estatePlan:bad}}}));
    assert.throws(()=>setEstate(zero,bad));
  }
  assert.equal(estateReport(zero,{...synthetic,summary:{calculationValid:false}}),null);
});

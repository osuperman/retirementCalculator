import test from 'node:test';
import assert from 'node:assert/strict';
import { zero, couple } from './fixtures.mjs';
import { simulatePlan, computeShortfallInfo } from '../src/finance/engine.js';
import { budgetAtAge, budgetError } from '../src/finance/lifestyle.js';
import { dollars } from '../src/ui/moneyFormat.js';
import { spendingLevels, eventPreview } from '../src/ui/spendingPreviews.js';
import { timelineEvents } from '../src/ui/timelineModel.js';
import { spendingSections } from '../src/ui/navigation.js';

const cash={...zero,balanceCash:300000,baseExpenses:12000,planThroughAge:71};
const preview=(plan,change)=>eventPreview(plan,simulatePlan(plan),change);
const trip={kind:'travel',amount:500};

test('SP01 everyday amounts use monthly equivalents at the same age, dates and scale',()=>{
  const plan={...cash,baseExpenses:51000};
  const levels=(source,amount)=>spendingLevels(source,simulatePlan(source),{amount})?.levels;
  const rows=levels(plan,59000);
  assert.deepEqual(rows[0],{label:'Current budget',annual:51000,monthly:4250});
  assert.equal(dollars.format(rows[1].monthly),'$4,916.67');
  assert.equal(rows[1].annual,59000);
  assert.equal(levels({...cash,baseExpenses:0},0),undefined);
  assert.equal(levels({...cash,baseExpenses:0,retirementSpendingZeroConfirmed:true},0)[0].monthly,0);
  // $1,000 + $500/month. At 60 only the first row applies, at 75% of
  // normal. The current target scales the original $18k to 2x its size.
  const detailed={...cash,baseExpenses:36000,lifestyleBudget:{enabled:true,simpleAnnual:0,level:'desired',
    items:[{label:'Groceries',essential:400,desired:1000},{label:'Travel',essential:0,desired:500,from:61}],
    phases:[{label:'Early',age:60,percent:75}]}};
  assert.deepEqual(levels(detailed,18000).map(r=>[r.monthly,r.annual]),[[600,7200],[1500,18000],[750,9000]]);
  assert.equal(levels(detailed,null).length,2);
});

test('SP02 extra travel ends after ten calendar years, with no change to the following year',()=>{
  const original=structuredClone(cash);
  const {projection,plan,first,last}=preview(cash,trip);
  assert.deepEqual([first,last],[2026,2035]);
  assert.deepEqual(projection.yearlyData.map(r=>r.spending),[...Array(10).fill(18000),12000,12000]);
  // 300,000 − 12 × 12,000 − 10 × 6,000.
  assert.equal(projection.summary.portfolioAtEnd,96000);
  assert.equal(budgetAtAge(plan,70).essential,0);
  assert.deepEqual(cash,original);
  const short=preview({...cash,planThroughAge:61,retirementAge:61},trip);
  assert.equal(short.last,2027);
  assert.equal(short.projection.yearlyData[0].spending,0);
  assert.throws(()=>preview(cash,{...trip,amount:0}),/positive/);
});

test('SP02 travel keeps prior travel entries, protected levels and adjusted category amounts',()=>{
  const existing={enabled:true,level:'desired',simpleAnnual:0,phases:[],items:[
    {label:'Groceries',essential:250,desired:400},{label:'Trips',essential:0,desired:100,from:62,to:72}]};
  // Double the category amounts. Travel already exists at $200/month starting at age 62.
  const source={...cash,lifestyleBudget:existing,baseExpenses:12000};
  const {plan}=preview(source,trip);
  assert.equal(budgetError(plan.lifestyleBudget),null);
  assert.deepEqual([60,62,69,70].map(age=>budgetAtAge(plan,age).amount),[15600,18000,18000,12000]);
  assert.equal(budgetAtAge(plan,60).essential,6000);
  const protectedPlan=preview({...source,lifestyleBudget:{...existing,level:'essential'},baseExpenses:6000},trip).plan;
  assert.equal(budgetAtAge(protectedPlan,62).essential,12000);
  assert.equal(budgetAtAge(protectedPlan,70).essential,6000);
  assert.equal(budgetAtAge(protectedPlan,70).desired,12000);
});

test('SP03 a dated gift replaces a single cost only with consent, leaving both partners intact',()=>{
  const source={mode:'couple',couple:couple({planThroughAge:71},{currentAge:62,planThroughAge:73},
    {...cash,expenseYear:2027,expenseAmount:4000,expenseMonth:3})};
  const original=structuredClone(source);
  const gift={kind:'gift',year:2029,amount:8000,month:6};
  assert.throws(()=>preview(source,gift),/replace/);
  const {plan,projection,first}=preview(source,{...gift,replace:true});
  assert.equal(first,2027);
  assert.deepEqual(source,original);
  assert.deepEqual(plan.couple.primary,source.couple.primary);
  assert.deepEqual(plan.couple.spouse,source.couple.spouse);
  assert.equal(plan.couple.shared.expenseMonth,6);
  assert.equal(projection.yearlyData[1].schedule.oneTime,0);
  assert.equal(projection.yearlyData[3].schedule.oneTime,8000);
  assert.equal(projection.summary.portfolioAtEnd,148000); // 300,000 − 12 × 12,000 − 8,000
  assert.throws(()=>preview(cash,{...gift,month:13}),/month/);
  assert.throws(()=>preview(cash,{...gift,year:2038}),/Year/);
});

test('SP04 purchase cash, installments and sale year use only the additional property',()=>{
  const property={name:'Cabin',startYear:2027,value:60000,balance:24000,months:24,apr:0,
    annualCosts:3000,annualRent:0,saleYear:2028,saleCostRate:0,growth:0};
  const change={kind:'property',property};
  const source={...cash,propertyDebt:{debts:[],properties:[{...property,name:'Other',balance:0,
    startYear:null,saleYear:null,annualCosts:1000}]}};
  const {plan,projection,propertyCosts}=preview(source,change);
  assert.equal(source.propertyDebt.properties.length,1);
  assert.equal(plan.propertyDebt.properties.length,2);
  assert.equal(propertyCosts.purchaseCash,36000);
  assert.equal(propertyCosts.annualCosts,3000);
  assert.equal(propertyCosts.payments,12000);
  assert.equal(projection.yearlyData[0].spending,13000);
  assert.equal(projection.yearlyData[1].spending,64000); // 13,000 + 36,000 + 12,000 + 3,000
  assert.equal(projection.yearlyData[2].spending,13000);
  assert.equal(projection.yearlyData[2].schedule.additional.sale,48000);
  assert.equal(projection.summary.portfolioAtEnd,141000); // 300,000 − 12 × 13,000 − 3,000
  const markers=timelineEvents(plan,projection).filter(e=>e.type==='property');
  assert.deepEqual(markers.map(e=>e.year),[2027,2028]);
  assert.ok(markers.every(e=>e.target.cost===spendingSections.property));
  const short=preview({...cash,balanceCash:40000},change);
  assert.equal(computeShortfallInfo(short.projection).firstShortfallYear,2027);
  assert.throws(()=>preview(cash,{kind:'property',property:{...property,saleYear:2027}}),/sale year/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {computeShortfallInfo} from '../src/finance/engine.js';
import {setBudget} from '../src/finance/lifestyle.js';
import {cautionReasons,buildOutlook} from '../src/ui/outlookModel.js';
import {scenarioStatus} from '../src/ui/scenarioComparison.js';
import {guardrailMarkets} from '../src/ui/guardrailModel.js';
import {questionResults} from '../src/ui/retirementQuestions.js';
import {zero} from './fixtures.mjs';

const yearlyData=Array.from({length:30},(_,i)=>({age:60+i,year:2026+i,phase:'retirement',unmetCashFlow:0}));
const status=patch=>computeShortfallInfo({yearlyData,summary:{
  portfolioAtRetirement:100000,portfolioAtEnd:30000,year1WithdrawalRate:.0449,
  totalUnmetCashFlow:0,year1Spending:20000,...patch,
}});

test('SC01 · Summary explains both triggers at the existing 4.5% and 30% boundaries',()=>{
  assert.equal(status({}).status,'ok');
  const high=status({year1WithdrawalRate:.045});
  assert.equal(high.status,'warning');
  assert.deepEqual(cautionReasons(high).map(c=>c.year),[2026]);
  const low=status({portfolioAtEnd:29999});
  assert.deepEqual(cautionReasons(low).map(c=>c.year),[2055]);
  const both=status({fullWithdrawalRate:.057,fullRetirementYear:2027,portfolioAtEnd:29999});
  const outlook=buildOutlook(yearlyData,both);
  assert.deepEqual(outlook.cautions.map(c=>c.year),[2027,2055]);
  assert.match(outlook.detail,/2027.*5\.7%.*4%.*30 retirement years.*2055.*30%/);
  assert.equal(status({fullWithdrawalRate:.01,year1WithdrawalRate:.08}).status,'ok');
  assert.equal(status({year1WithdrawalRate:null}).status,'ok');
  const empty=status({portfolioAtRetirement:0,year1WithdrawalRate:null});
  assert.deepEqual(cautionReasons(empty).map(c=>c.label),['No balance to compare']);
  assert.deepEqual(cautionReasons(status({totalUnmetCashFlow:15000,year1WithdrawalRate:.08})),[]);
});

test('SC02 · The age grid checks five annual budgets at opening prices',()=>{
  const row={valid:true,failed:false,baseExpenses:51000};
  assert.equal(scenarioStatus(row,254999),'close');
  assert.equal(scenarioStatus(row,255000),'lasts');
  assert.equal(scenarioStatus({...row,baseExpenses:0},0),'lasts');
  assert.equal(scenarioStatus({...row,failed:true},260000),'short');
});

test('SC03 · Two cash years isolate completed tests, spending cuts and protected costs',()=>{
  const plan={...zero,planThroughAge:61,balanceCash:100000,baseExpenses:51000,
    flexibleTriggerRate:.1,flexibleCutRate:.1,investmentFee:0,portfolioVolatility:0};
  const {on,off}=guardrailMarkets(plan,7);
  assert.deepEqual([off.bounds.lower,off.cutCount,off.avgCutDollars],[0,0,0]);
  assert.deepEqual([on.bounds.lower,on.cutCount,on.avgCutYears,on.avgCutDollars,on.realMedianEnd],[1,7,1,5100,3100]);
  // $11,400 essentials, $600 extras, $4,000 healthcare. A 100% cut can remove only $600.
  const detailed=setBudget({...plan,healthcarePre65:4000,flexibleCutRate:1},
    {enabled:true,simpleAnnual:12000,level:'desired',items:[{label:'Food',essential:950,desired:1000,from:null,to:null}],phases:[]});
  const protectedCosts=guardrailMarkets(detailed,7);
  assert.deepEqual([protectedCosts.on.avgCutDollars,protectedCosts.on.realMedianEnd],[600,68600]);
  const essentials=guardrailMarkets({...detailed,baseExpenses:11400,lifestyleBudget:{...detailed.lifestyleBudget,level:'essential'}},7);
  assert.deepEqual([essentials.on.cutCount,essentials.on.avgCutDollars,essentials.on.avgCutYears],[0,0,0]);
});

test('Search keeps broad topics, prerequisites and optional guidance separate from direct actions',()=>{
  const choices=[{id:'generic'}];
  assert.equal(questionResults(choices,'retirement',{}),choices);
  const text='Can I afford to retire earlier?';
  const [action,guide]=questionResults(choices,text,{});
  assert.equal(action.kind,'retirement');
  assert.equal(guide.question,'earlier');
  assert.equal(questionResults(choices,text,{blocked:true})[0].tool,'questions');
  const survivor='What if my spouse dies first?';
  assert.equal(questionResults(choices,survivor,{couple:false})[0].tool,'questions');
  assert.equal(questionResults(choices,survivor,{couple:true})[0].kind,'survivor');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { couple,zero } from './fixtures.mjs';
import { runMonteCarlo,simulatePlan } from '../src/finance/engine.js';
import { setBudget } from '../src/finance/lifestyle.js';
import { guardrailDefaults,guardrailMarkets,guardrailPlan,guardrailPreview } from '../src/ui/guardrailModel.js';

const single={...zero,balanceCash:100000,baseExpenses:10000,planThroughAge:63};
const joint={mode:'couple',couple:couple({planThroughAge:63},{planThroughAge:63},single)};
const rule={trigger:10,cut:20,market:'plan',loss:30};

test('The rule triggers strictly above the threshold and spending recovers after one year',()=>{
  for (const plan of [single,joint]) {
    const {off,on,rows,yearsCut,totalCut,largest}=guardrailPreview(plan,rule,false);
    assert.deepEqual(rows.map(row=>row.cut),[0,0,2000,0]);
    assert.deepEqual(rows.map(row=>row.spending),[10000,10000,8000,10000]);
    assert.equal(rows[1].priorChange,-.1);
    assert.equal(yearsCut,1);
    assert.equal(totalCut,2000);
    assert.equal(largest.year,2028);
    assert.equal(off.ending,60000);
    assert.equal(on.ending,62000);
  }
});

test('Preview losses are temporary, and plan edits touch only the relevant guardrail settings',()=>{
  const original={...single,balanceCash:0,balanceTaxable:500000,retirementShockRate:-.05,flexibleSpending:false};
  const before=structuredClone(original);
  const trial=guardrailPreview(original,{...rule,market:'loss',loss:50},false);
  assert.deepEqual(original,before);
  assert.equal(trial.plan.retirementShockRate,-.05);
  assert.equal(trial.rows[1].cut,2000);
  assert.equal(guardrailPreview(original,rule,false).rows[1].cut,0);
  assert.deepEqual(trial.plan,{...original,flexibleSpending:true,flexibleTriggerRate:.1,flexibleCutRate:.2});
  assert.equal(guardrailDefaults(trial.plan).market,'plan');
  const edited=guardrailPlan(joint,rule,false);
  assert.equal(edited.couple.primary,joint.couple.primary);
  assert.equal(edited.couple.spouse,joint.couple.spouse);
  assert.deepEqual(edited.couple.shared,{...joint.couple.shared,flexibleSpending:false,flexibleTriggerRate:.1,flexibleCutRate:.2});
});

test('Detailed budgets preserve essentials while medical bills remain outside the cut',()=>{
  const detailed=setBudget({...single,healthcarePre65:4000},{enabled:true,simpleAnnual:10000,level:'desired',
    items:[{label:'Housing and food',essential:950,desired:1000,from:null,to:null}],phases:[]});
  const report=guardrailPreview(detailed,{...rule,cut:100},false);
  assert.equal(report.rows[1].cut,600);
  assert.equal(report.rows[1].spending,15400);
  assert.equal(guardrailPreview({...detailed,baseExpenses:11400,lifestyleBudget:{...detailed.lifestyleBudget,level:'essential'}},rule,false).totalCut,0);
});

test('Annual guardrail figures use opening prices for cuts and closing prices for savings',()=>{
  const p={...single,inflation:.05};
  const future=guardrailPreview(p,rule,false);
  const today=guardrailPreview(p,rule,true);
  assert.equal(today.rows[2].cut,future.rows[2].cut/1.05**2);
  assert.equal(today.on.ending,future.on.ending/1.05**4);
  assert.equal(today.off.ending,simulatePlan(p).yearlyData.at(-1).total/1.05**4);
  assert.deepEqual(today.rows.map(x=>x.year),future.rows.map(x=>x.year));
});

test('Matched markets reuse the standard seed and classify guardrail use consistently',()=>{
  const plan=guardrailPlan({...single,balanceCash:33000},rule);
  const {off,on}=guardrailMarkets(plan,8);
  assert.equal(off.cutCount,0);
  assert.deepEqual(on.bounds,runMonteCarlo(plan,8,{seed:721}).bounds);
  assert.deepEqual(off.bounds,runMonteCarlo({...plan,flexibleSpending:false},8,{seed:721}).bounds);
  assert.equal(on.cutCount,8);
});

test('Bad guardrail settings and unresolved plans do not produce projections',()=>{
  for (const invalid of ['',NaN,null,-1,101,Infinity]) {
    assert.throws(()=>guardrailPlan(single,{...rule,trigger:invalid}));
    assert.throws(()=>guardrailPlan(single,{...rule,cut:invalid}));
    assert.throws(()=>guardrailPreview(single,{...rule,market:'loss',loss:invalid},false));
  }
  assert.throws(()=>guardrailPreview({...single,healthcarePre65:3000,useAcaSubsidyEstimate:true,acaEligible:false},rule,false));
});

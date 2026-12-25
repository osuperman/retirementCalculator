import test from 'node:test';
import assert from 'node:assert/strict';
import { computeShortfallInfo, DEFAULT_INPUTS, normalizeInputs, simulatePlan } from '../src/finance/engine.js';
import { forecastOutcome } from '../src/ui/forecasts.js';
import { guardrailDefaults, guardrailPreview } from '../src/ui/guardrailModel.js';
import { groupReport, projectChoice } from '../src/ui/savedComparison.js';
import { zero } from './fixtures.mjs';

test('forecast outcomes pair the first shortfall or last year with the ages in that projection',()=>{
  const plans=[{...zero,balanceCash:500000,baseExpenses:12000,planThroughAge:65},
    normalizeInputs({...DEFAULT_INPUTS,mode:'couple'})];
  for (const plan of plans) {
    const results=simulatePlan(plan);
    const gap=computeShortfallInfo(results).firstShortfallYear;
    const row=results.yearlyData.find(r=>r.year===gap) ?? results.yearlyData.at(-1);
    const ages=plan.mode==='couple'?'Ages '+row.primaryAge+' / '+row.spouseAge:'Age '+row.age;
    assert.equal(forecastOutcome(plan).through,row.year+' · '+ages);
  }
});

test('guardrail graph uses projected retirement spending and keeps the essentials reference at today’s prices',()=>{
  const inputs={...zero,retirementAge:61,inflation:.03,balanceCash:500000,
    baseExpenses:12000,planThroughAge:75,lifestyleBudget:{enabled:true,
      simpleAnnual:12000,level:'desired',items:[{label:'Groceries',essential:500,desired:1000}],phases:[]}};
  const original=structuredClone(inputs);
  const rule={...guardrailDefaults(inputs),market:'plan'};
  const plan=simulatePlan(inputs,{useFlexibleSpending:false});
  for (const real of [false,true]){
    const {rows}=guardrailPreview(inputs,rule,real);
    assert.ok(rows.length>1);
    for (const row of rows) {
      const i=plan.yearlyData.findIndex(r=>r.year===row.year);
      assert.equal(row.fixedSpending,plan.yearlyData[i].spending/(real?1.03**i:1));
      assert.equal(row.essentialBudget,6000);
    }
    assert.deepEqual(inputs,original);
  }
});

test('plan comparison totals include only each plan’s own years in the chosen dollars',()=>{
  const plans=[projectChoice({...zero,baseExpenses:24000,planThroughAge:65,inflation:.02}),
    projectChoice({...zero,baseExpenses:12000,planThroughAge:70,inflation:.04})];
  for (const real of [false,true]){
    const report=groupReport(plans,real);
    assert.equal(report.unequalPeriods,true);
    assert.equal(report.years.at(-1).records[0],undefined);
    assert.deepEqual(report.gaps,plans.map(p=>p.results.yearlyData.reduce((sum,row,i)=>
      sum+row.unmetCashFlow/(real?(1+p.display.inflation)**i:1),0)));
    assert.ok(report.gaps.every(total=>total>0));
  }
});

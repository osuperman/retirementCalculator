import { computeShortfallInfo, getDisplayInputs, runMonteCarlo, simulatePlan } from '../finance/engine.js';
import { inheritancesFor } from './inheritance.js';
import { homeSaleFor } from './homeSale.js';
import { POLICY_DEFAULTS } from '../finance/policy.js';
import { inputError } from '../finance/inputValidation.js';
import { budgetAtAge } from '../finance/lifestyle.js';

const owner = inputs => inputs.mode==='couple' ? inputs.couple.shared : inputs;
const update = (inputs,patch) => inputs.mode==='couple'
  ? {...inputs,couple:{...inputs.couple,shared:{...owner(inputs),...patch}}}
  : {...inputs,...patch};

export function guardrailDefaults(inputs) {
  const plan=owner(inputs);
  const percent=field=>Number(((plan[field] ?? POLICY_DEFAULTS[field])*100).toPrecision(14));
  return {trigger:percent('flexibleTriggerRate'),cut:percent('flexibleCutRate'),
    loss:plan.retirementShockRate==null ? 30 : -percent('retirementShockRate'),
    market:plan.retirementShockRate==null ? 'loss' : 'plan'};
}

function fraction(value) {
  const n=Number(value);
  if (!['number','string'].includes(typeof value) || !String(value).trim() || !Number.isFinite(n) || n<0 || n>100)
    throw Error('Enter a percentage from 0 to 100.');
  return n/100;
}

// The stress path is a preview only. Saving a rule must not persist a test loss.
export function guardrailPlan(inputs,{trigger,cut},enabled=true) {
  const next=update(inputs,{flexibleSpending:enabled,flexibleTriggerRate:fraction(trigger),flexibleCutRate:fraction(cut)});
  const problem=inputError(next);
  if (problem) throw Error(problem);
  return next;
}

function figures(projection,growth) {
  const {yearlyData:rows,summary}=projection;
  if (!summary.calculationValid || !rows.length) throw Error('We couldn’t finish this test. Check your current plan or try a different market loss.');
  const gap=computeShortfallInfo(projection);
  return {
    firstGap:gap.firstShortfallYear,
    unpaid:rows.reduce((sum,row,i)=>sum+(row.unmetCashFlow || 0)/growth**i,0),
    ending:rows.at(-1).total/growth**rows.length,
  };
}

export function guardrailPreview(inputs,rule,real) {
  const plan=guardrailPlan(inputs,rule);
  if (!['plan','loss'].includes(rule.market)) throw Error('Choose a market test.');
  const scenario=rule.market==='plan' ? plan : update(plan,{retirementShockRate:-fraction(rule.loss)});
  const growth=real ? 1+getDisplayInputs(plan).inflation : 1;
  const fixed=simulatePlan(scenario,{useFlexibleSpending:false});
  const tested=simulatePlan(scenario,{useFlexibleSpending:true});
  const off=figures(fixed,growth);
  const on=figures(tested,growth);
  const shared=owner(plan);
  const rows=tested.yearlyData.flatMap((row,i)=>{
    if (row.phase==='accumulation') return [];
    const open=growth**i;
    const close=open*growth;
    const before=i<2 ? tested.summary.currentTotal : tested.yearlyData[i-2].total;
    const after=tested.yearlyData[i-1]?.total;
    const budget=budgetAtAge(shared,row.age);
    return [{
      year:row.year,age:row.age,spouseAge:row.spouseAge,
      priorChange:i>0 && before>0 ? (after-before)/before : null,
      cut:(row.flexCut || 0)/open,
      spending:row.spending/open,
      fixedSpending:fixed.yearlyData[i].spending/open,
      // A reference for the full-year category budget, before partial-year and survivor adjustments.
      essentialBudget:budget ? budget.essential : null,
      unpaid:(row.unmetCashFlow || 0)/open,
      ending:row.total/close,
      fixedEnding:fixed.yearlyData[i].total/close,
    }];
  });
  if (!rows.length) throw Error('Include at least one retirement year to preview a spending rule.');
  const cuts=rows.filter(row=>row.cut>0);
  const largest=cuts.reduce((peak,row)=>row.cut>(peak?.cut ?? 0)?row:peak,null);
  const totalCut=cuts.reduce((sum,row)=>sum+row.cut,0);
  const notices=[...new Set([...(fixed.summary.modelNotices ?? []),...(tested.summary.modelNotices ?? [])])];
  const sale=homeSaleFor(scenario,tested,real);
  return {plan,tested,rows,off,on,totalCut,largest,yearsCut:cuts.length,notices,
    sales:sale && rows.some(r=>r.year===sale.year) ? [sale] : [],deposits:inheritancesFor(scenario,tested,real)};
}

// Both runs use the same generator, seed, horizon and assumptions. Only the
// spending switch changes. The Monte Carlo engine supplies its own returns.
export function guardrailMarkets(plan,count=500,progress) {
  function run(flexibleSpending) {
    const {bounds,invalidRunCount,cutCount,avgCutYears,avgCutDollars,realMedianEnd}=runMonteCarlo(update(plan,{flexibleSpending}),count,{seed:721});
    return {bounds,invalidRunCount,cutCount,avgCutYears,avgCutDollars,realMedianEnd};
  }
  const off=run(false);
  progress?.();
  return {off,on:run(true),count};
}

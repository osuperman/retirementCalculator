import { getDisplayInputs, simulatePlan, simulateWithReturns } from '../finance/engine.js';
import { marketGenerator } from '../finance/risk.js';
import { distributionYears } from '../finance/policy.js';
import { fundingBounds } from '../finance/fundingStatus.js';
import { stressEffect, stressFigures, stressOptions, stressTrial } from './stressModel.js';

const ranges = {
  crash:[-50,0], returns:[-2,8], prices:[1,6], health:[3,13],
  benefits:[0,50], life:[1,11],
};

export function sweepOptions(inputs) {
  return stressOptions(inputs).filter(choice=>!choice.disabled).map(choice=>{
    const [variable,...other] = choice.fields;
    if (variable.money) return {...choice,variable,other,low:'',high:''};
    const [low,high] = ranges[choice.id];
    return {...choice,variable,other,low,high:Math.min(variable.max,high)};
  }).filter(choice=>choice.variable.money || choice.low<choice.high);
}

function readNumber(value,min,max,integer=false) {
  if ((typeof value!=='number' && typeof value!=='string') || String(value).trim()==='' ||
      !Number.isFinite(+value) || +value<min || +value>max || (integer && !Number.isInteger(+value)))
    throw Error('Enter '+(integer?'whole numbers ':'numbers ')+'from '+min+' to '+max+'.');
  return +value;
}

// Test an explicit grid. Tax and benefit thresholds can break monotonicity,
// so every point is calculated and candidates beyond a failure are retained.
export function stressSweep(inputs,{id,from,to,values={}}) {
  const choice=sweepOptions(inputs).find(c=>c.id===id);
  if (!choice) throw Error('Choose an available test.');
  const {field,min,max,percent} = choice.variable;
  const low=readNumber(from,min,max,!percent);
  const high=readNumber(to,min,max,!percent);
  if (low>=high) throw Error('The upper value must exceed the lower value.');
  const steps=percent ? 10 : Math.min(10,high-low);
  const points=Array.from({length:steps+1},(_,i)=>{
    const value=low+(high-low)*i/steps;
    return percent ? Number(value.toFixed(4)) : Math.round(value);
  });
  if (new Set(points).size!==points.length) throw Error('Use a wider range for distinct values.');
  for (const extra of choice.other) {
    readNumber(values[extra.field] ?? extra.value,extra.min,extra.max,!extra.percent);
  }
  let reference;
  return points.map(value=>{
    try {
      const trial=stressTrial(inputs,[id],{...values,[field]:value});
      reference ??= trial.results;
      const firstCutYear=id==='benefits' ? getDisplayInputs(trial.plan).ssReductionYear : null;
      return {value,effect:stressEffect(reference,trial.results,firstCutYear),
        real:stressFigures(trial.results,trial.plan,true),nominal:stressFigures(trial.results,trial.plan,false)};
    } catch(error) {
      return {value,error:error.message};
    }
  });
}

export function sequenceWindow(inputs) {
  const plan=getDisplayInputs(inputs);
  const years=distributionYears(inputs,plan.projectionStartYear);
  return {
    years,max:Math.min(10,years),
    first:plan.projectionStartYear+Math.max(0,plan.retirementAge-plan.currentAge),
    ordinaryReturn:plan.postReturn,
  };
}

export function sequenceTrials(inputs,values) {
  const {years,max,ordinaryReturn}=sequenceWindow(inputs);
  if (max<2 || !Array.isArray(values) || values.length<2 || values.length>max)
    throw Error('Choose at least two returns within the retirement period.');
  const path=values.map(v=>readNumber(v,-100,100)/100);
  return [path,[...path].reverse()].map((returns,i)=>{
    const yearlyReturns=returns.concat(Array(years-path.length).fill(ordinaryReturn));
    const results=simulatePlan(inputs,{yearlyReturns,useFlexibleSpending:false});
    if (!results.summary.calculationValid || !results.yearlyData.length)
      throw Error(results.summary.blockers?.[0]?.message || 'We couldn’t estimate the effect of these returns. Check the amounts you entered and try again.');
    return {plan:inputs,results,name:i?'Reverse order':'Entered order',returns};
  });
}

function annual(trial,real) {
  const rows=trial.results.yearlyData;
  const growth=real ? 1+getDisplayInputs(trial.plan).inflation : 1;
  return rows.map((r,i)=>({
    year:r.year,total:r.total/growth**(i+1),unpaid:(r.unmetCashFlow ?? 0)/growth**i,
  }));
}

export function stressTimeline(open,trial,real) {
  const original=annual(open,real);
  const tested=annual(trial,real);
  if (original[0].year!==tested[0].year) throw Error('Plans must start in the same year.');
  return tested.map((row,i)=>({
    ...row,open:original[i]?.total ?? null,openUnpaid:original[i]?.unpaid ?? null,
    difference:original[i] ? row.total-original[i].total : null,
  }));
}

// Both generators consume identical seeded draws over the *longer* horizon.
// This preserves the same underlying shocks across different return means,
// and lets a selected first-year decline override just that year's draw.
export function matchedStress(inputs,trial,count=500,progress) {
  if (!Number.isInteger(count) || count<1 || count>500) throw Error('Invalid simulation count.');
  const plans=[inputs,trial].map(plan=>{
    const display=getDisplayInputs(plan);
    const working=Math.max(0,display.retirementAge-display.currentAge);
    const years=display.planThroughAge-display.currentAge+1;
    const draw=marketGenerator(display,{seed:721},working);
    return {display,plan,working,years,draw,funded:0,unresolved:0};
  });
  if (plans[0].display.projectionStartYear!==plans[1].display.projectionStartYear || plans[0].working!==plans[1].working)
    throw Error('Tests must start and retire in the same years.');
  const years=Math.max(...plans.map(p=>p.years));
  for (let n=1;n<=count;n++) {
    for (const p of plans) {
      const shock=p.display.retirementShockRate;
      const marketPath=p.draw(years).marketPath.slice(0,p.years).map(({returnRate,cashRate},i)=>({
        returnRate: i===p.working && shock!=null ? shock : returnRate, cashRate,
      }));
      const outcome=simulateWithReturns(p.plan,undefined,{marketPath,useFlexibleSpending:false});
      if (outcome.invalid) p.unresolved++;
      else if (!outcome.depleted) p.funded++;
    }
    if (n%25===0) progress?.(n);
  }
  return plans.map(({funded,unresolved})=>({count,funded,unresolved,...fundingBounds(funded,unresolved,count)}));
}

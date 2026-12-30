import { afterTaxWealth } from '../finance/accountRules.js';
import { effectiveSsClaimAge, getDisplayInputs, getFederalTaxParams, simulatePlan } from '../finance/engine.js';
import { inputError } from '../finance/inputValidation.js';
import { compareRoth } from '../finance/rothOptimizer.js';

export const goals = {
  wealth:'Highest estimated after-tax ending portfolio value',
  tax:'Lowest total tax',
  rmd:'Lowest required withdrawals',
  surcharge:'Lowest Medicare surcharges',
  subsidy:'Most Marketplace premium assistance',
  spending:'Highest annual spending limit',
};

export function ownersFor(inputs) {
  return inputs.mode === 'couple' ? ['primary','spouse'] : ['individual'];
}

export function scheduleYears(inputs) {
  const p = getDisplayInputs(inputs);
  return Array.from({length:p.planThroughAge - p.currentAge + 1}, (_, i) => {
    const year = p.projectionStartYear + i;
    const ages = {};
    for (const owner of ownersFor(inputs)) {
      const person = owner === 'individual' ? inputs : inputs.couple[owner];
      const age = person.currentAge + i;
      if (age >= person.retirementAge && age <= 125 && (owner === 'individual' || year <= (person.deathYear ?? Infinity))) ages[owner] = age;
    }
    return {year, ages};
  }).filter(r => Object.keys(r.ages).length);
}

// The original manual amounts stay on each person. Clearing the override
// returns that owner to the prior three conversion windows.
export function withSchedules(inputs, amounts, name, rate, protect) {
  const person = (source, owner) => ({
    ...source, rothSchedule:amounts == null ? null : {name,rate,protect,amounts:{...amounts[owner]}},
  });
  const next = inputs.mode === 'couple' ? {...inputs, couple:{...inputs.couple,
    primary:person(inputs.couple.primary,'primary'), spouse:person(inputs.couple.spouse,'spouse'),
  }} : person(inputs,'individual');
  const issue = inputError(next);
  if (issue) throw Error(issue);
  return next;
}

// Divide household bracket room fairly across retired owners. Recompute the
// available room after the engine has applied withdrawals, RMDs and taxes.
function coupleCandidates(inputs, rate, protect) {
  const {inflation, projectionStartYear:start} = inputs.couple.shared;
  const years = scheduleYears(inputs);
  const build = (name, amounts) => {
    const plan = withSchedules(inputs,amounts,name,rate,protect);
    const {yearlyData:rows,summary} = simulatePlan(plan);
    return {name,plan,rows,summary};
  };
  const none = build('No conversions', {});
  const candidates = [none];
  for (const bracket of [12,22,24]) {
    const ceiling = row => getFederalTaxParams(row.year,inflation,row.filingStatus)
      .ordinaryBrackets.find(b=>b[2]===bracket/100)[1];
    let choice = none;
    let previous;
    for (let pass=0; pass<6; pass++) {
      const amounts = {primary:{},spouse:{}};
      for (const {year,ages} of years) {
        const row = choice.rows[year-start];
        if (row?.ordinaryAfterDeduction == null || !(row.k401 + row.tradIra + row.conversion > 0)) continue;
        const owners = Object.keys(ages);
        const room = (ceiling(row)-row.ordinaryAfterDeduction) * (pass ? .75 : 1);
        const target = Math.floor((row.conversion+room) / (1+inflation)**(year-start) / (100*owners.length))*100;
        if (target > 0) for (const key of owners) amounts[key][ages[key]] = target;
      }
      const signature = JSON.stringify(amounts);
      if (previous === signature) break;
      previous = signature;
      choice = build(bracket+'% · household', amounts);
    }
    if (choice.rows.some(r=>r.conversion>0 && r.ordinaryAfterDeduction>ceiling(r)+1)) choice.missed = true;
    candidates.push(choice);
  }
  for (const owner of ['primary','spouse']) {
    const person = inputs.couple[owner];
    const amounts = {};
    for (const {ages} of years) {
      if (ages[owner] < effectiveSsClaimAge(person.ssAge)) amounts[ages[owner]] = 25000;
    }
    if (Object.keys(amounts).length) candidates.push(build((owner==='primary'?'Primary':'Spouse')+' · $25k before SS',{[owner]:amounts}));
  }
  return candidates;
}

function candidates(inputs, rate, protect) {
  if (inputs.mode === 'couple') return coupleCandidates(inputs,rate,protect);
  const report = compareRoth(inputs,rate,protect);
  if (report.message) throw Error(report.message);
  return report.choices.filter(c=>c.name!=='Current schedule' && (c.name!=='Manual settings' || inputs.rothSchedule))
    .map(c=>({name:c.name, rows:c.rows, summary:c.summary, missed:c.issues.includes('Above target'),
      plan:withSchedules(inputs,c.amounts ? {individual:c.amounts} : null,c.name,rate,protect)}));
}

export const expenseGap='Portfolio and income fall short of expenses';

function summarize(choice,reference,rate,protect,real) {
  const {name,plan,rows} = choice;
  const {inflation,projectionStartYear:start} = getDisplayInputs(plan);
  const issues = [];
  if (choice.missed) issues.push('Above target');
  if (choice.summary.depleted) issues.push(expenseGap);
  if (protect && rows.some((r,i)=>r.cash+1 < Math.min(reference[i]?.cash ?? 0,r.cashFloor))) issues.push('Uses reserve');
  if (rows.some((r,i)=>r.flexCut>(reference[i]?.flexCut || 0)+1)) issues.push('More cuts');
  const totals = {tax:0,medical:0,rmd:0,conversion:0,subsidy:0,surcharge:0,unpaid:0};
  const series = rows.map(r=>{
    const factor = real ? (1+inflation)**(r.year-start) : 1;
    const closing = real ? factor*(1+inflation) : 1;
    const flows = {
      tax:(r.fullYearTax ?? r.tax)/factor, medical:(r.medicalCost || 0)/factor,
      rmd:(r.rmdAmount || 0)/factor, conversion:(r.conversion || 0)/factor,
      subsidy:(r.acaSubsidy || 0)/factor, surcharge:(r.irmaaSurcharge || 0)/factor, unpaid:(r.unmetCashFlow || 0)/factor,
    };
    for (const key in totals) totals[key]+=flows[key];
    return {year:r.year,age:r.age,spouseAge:r.spouseAge,...flows,roth:r.roth/closing,deferred:(r.k401+r.tradIra)/closing,
      wealth:afterTaxWealth(r,rate,real?inflation:0,start),
      primary:(r.ownerDetails?.primary?.conversion || 0)/factor,spouse:(r.ownerDetails?.spouse?.conversion || 0)/factor};
  });
  const wealth = series.at(-1)?.wealth;
  const valid = rows.length === reference.length && choice.summary.calculationValid &&
    [wealth,...Object.values(totals)].every(Number.isFinite);
  if (!valid) issues.unshift('Unresolved');
  return {name,plan,issues,valid,series,wealth,...totals};
}

export function exploreRoth(inputs, {rate=22,protect=true,real=false,custom=null}={}) {
  const issue = inputError(inputs);
  if (issue) throw Error(issue);
  const current = simulatePlan(inputs);
  if (!current.summary.calculationValid || !current.yearlyData.length) throw Error('Check the details in your current plan before comparing Roth conversions.');
  const options = candidates(inputs,rate,protect);
  const reference = options[0].rows;
  if (custom) {
    const name='Custom schedule';
    const plan=withSchedules(inputs,custom,name,rate,protect);
    const trial=simulatePlan(plan);
    if (!trial.summary.calculationValid) throw Error('The custom schedule could not be calculated. Review the amounts.');
    options.push({name,plan,rows:trial.yearlyData,summary:trial.summary});
  }
  return [{name:'Open plan',plan:inputs,rows:current.yearlyData,summary:current.summary}, ...options]
    .map(c=>summarize(c,reference,rate,protect,real));
}

export function rankRoth(options,goal,limits) {
  const maximize = ['wealth','subsidy','spending'].includes(goal);
  const value = choice => goal==='spending' ? limits?.[choice.name]?.amount : choice[goal];
  return options.filter(c=>c.valid && Number.isFinite(value(c)) &&
    (goal==='spending' ? !limits[c.name].unresolved && c.issues.every(s=>s===expenseGap) : !c.issues.length))
    .sort((a,b)=>(maximize?1:-1)*(value(b)-value(a)) || b.wealth-a.wealth)[0];
}

export function leadYear(baseline, selected) {
  let first = null;
  for (let i=0;i<selected.series.length;i++) {
    const row=selected.series[i];
    if (Math.round(row.wealth) <= Math.round(baseline.series[i].wealth)) first=null;
    else first ??= row.year;
  }
  return first;
}

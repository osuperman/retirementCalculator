import {afterTaxWealth} from './accountRules.js';
import {simulatePlan, getFederalTaxParams, effectiveSsClaimAge, federalPovertyLevel} from './engine.js';

export function compareRoth(inputs, exitRate = 22, protectReserve = true) {
  const unavailable = message => ({choices:[],best:undefined,message});
  if (inputs.mode === 'couple') return unavailable('Automatic comparisons currently support one person.');
  if (inputs.retirementAge>inputs.planThroughAge) return unavailable('Extend the plan through retirement to compare strategies.');
  const project = amounts => simulatePlan({...inputs, rothSchedule:{amounts}});
  const initial = project({});
  if (initial.summary.blocked) return unavailable('Resolve missing eligibility and account information before comparing conversions.');
  const base = initial.yearlyData;
  if (!base.length) return unavailable('Review plan inputs before comparing strategies.');
  const first = base[0].year;
  const factor = row => (1 + inputs.inflation) ** (row.year - first);
  const ss = effectiveSsClaimAge(inputs.ssAge);
  function summarize(name, amounts, {yearlyData:rows, summary}) {
    const sum = key => rows.reduce((s,r)=>s+(r[key] || 0)/factor(r),0);
    const taxes = rows.reduce((s,r)=>s+(r.fullYearTax ?? r.tax)/factor(r),0);
    const end = rows.at(-1);
    const wealth = afterTaxWealth(end,exitRate,inputs.inflation,first);
    const issues = [];
    if (!summary.calculationValid || !Number.isFinite(wealth)) issues.push('Calculation needs review');
    if (summary.depleted) issues.push('Unpaid bills');
    if (rows.some((r,i)=>r.flexCut > (base[i].flexCut || 0)+1)) issues.push('More spending cuts');
    if (protectReserve && rows.some((r,i)=>r.cash+1 < Math.min(base[i].cash,r.cashFloor))) issues.push('Uses your cash reserve');
    return {name, amounts, rows, summary, issues, wealth, taxes, health:sum('medicalCost'),
      converted:sum('conversion'), subsidy:sum('acaSubsidy'), surcharge:sum('irmaaSurcharge')};
  }
  const choices = [summarize('No conversions',{},initial)];
  if (inputs.rothSchedule?.amounts)
    choices.push(summarize('Current schedule',inputs.rothSchedule.amounts,simulatePlan(inputs)));
  if (inputs.conversionBridge || inputs.conversionMid || inputs.conversionFinal)
    choices.push(summarize('Manual settings',null,simulatePlan({...inputs,rothSchedule:null})));
  const strategies = [12,22,24];
  if(inputs.useAcaSubsidyEstimate && inputs.retirementAge<65) strategies.push('Marketplace');
  if(inputs.planThroughAge>=65) strategies.push('Medicare');
  for (const rate of strategies) {
    const threshold = r => {
      if (rate==='Marketplace') return 4*federalPovertyLevel(inputs.householdSize,r.year,inputs.inflation)-100;
      if (rate==='Medicare') {
        const year=r.year+2;
        const joint=inputs.filingStatus!=='single';
        return (year>=2027 ? (joint?224000:112000) : (joint?218000:109000))*
          (1+inputs.inflation)**Math.max(0,year-2027)-100;
      }
      return getFederalTaxParams(r.year,inputs.inflation,inputs.filingStatus)
        .ordinaryBrackets.find(b=>b[2]===rate/100)[1];
    };
    const measured = r => rate==='Marketplace' ? r.magi+Math.max(0,r.ss-r.taxableSs)
      : rate==='Medicare' ? r.magi : r.ordinaryAfterDeduction;
    const windows = rate==='Marketplace' ? [['before 65',age=>age<65]] :
      rate==='Medicare' ? [['first surcharge threshold',age=>age>=63 && age+2<=inputs.planThroughAge]] : [
        ['before SS',age=>age<ss],
        ['all retirement',()=>true],
        ['65 onward',age=>age>=65],
      ];
    for (const [window, eligible] of windows) {
      let projection = initial;
      let amounts = {};
      // Recompute room as taxes, withdrawals and taxable benefits change.
      // Bound the iteration and exclude unresolved overshoots from ranking.
      for (let pass=0;pass<6;pass++) {
        const next = {};
        for (const r of projection.yearlyData) {
          if (r.age<inputs.retirementAge || !eligible(r.age) || r.ordinaryAfterDeduction == null) continue;
          const room = (threshold(r)-measured(r))/factor(r);
          const actual = r.conversion/factor(r);
          const target = Math.floor((actual+room*(pass ? 0.75 : 1))/100)*100;
          if (target>0 && (r.k401>0 || r.tradIra>0 || actual>0)) next[r.age]=target;
        }
        if (JSON.stringify(next)===JSON.stringify(amounts)) break;
        amounts=next;
        projection=project(amounts);
      }
      const result=summarize(rate+(typeof rate==='number'?'%':'')+' · '+window,amounts,projection);
      if (projection.yearlyData.some(r=>r.conversion>0 && measured(r)>threshold(r)+1))
        result.issues.push('Above target');
      choices.push(result);
    }
  }
  const best = choices.filter(c=>!c.issues.length).sort((a,b)=>b.wealth-a.wealth)[0];
  return {choices,best};
}

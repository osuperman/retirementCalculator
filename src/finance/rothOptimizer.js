import {simulatePlan, getFederalTaxParams, effectiveSsClaimAge} from './engine.js';

export function compareRoth(inputs, exitRate = 22, protectReserve = true) {
  if (inputs.mode === 'couple') throw new Error('Individual projections only');
  const project = amounts => simulatePlan({...inputs, rothSchedule:{amounts}}).yearlyData;
  const base = project({});
  const first = base[0].year;
  const factor = row => (1 + inputs.inflation) ** (row.year - first);
  const ss = effectiveSsClaimAge(inputs.ssAge);
  function summarize(name, amounts, rows) {
    const sum = key => rows.reduce((s,r)=>s+(r[key] || 0)/factor(r),0);
    const end = rows.at(-1);
    const deferred = end.k401 + end.tradIra + end.inherited;
    const wealth = (end.total - deferred * exitRate/100)/factor(end);
    const issues = [];
    if (rows.some(r=>r.calculationValid === false) || !Number.isFinite(wealth)) issues.push('Calculation needs review');
    if (rows.some(r=>r.unmetCashFlow > 1)) issues.push('Unfunded spending');
    if (rows.some((r,i)=>r.flexCut > (base[i].flexCut || 0)+1)) issues.push('Extra spending cuts');
    if (protectReserve && rows.some((r,i)=>r.cash+1 < Math.min(base[i].cash,r.cashFloor))) issues.push('Lower cash below reserve');
    return {name, amounts, rows, issues, wealth, taxes:sum('tax'), health:sum('medicalCost'),
      converted:sum('conversion'), subsidy:sum('acaSubsidy'), surcharge:sum('irmaaSurcharge')};
  }
  const choices = [summarize('No conversions',{},base)];
  if (inputs.rothSchedule?.amounts)
    choices.push(summarize('Current schedule',inputs.rothSchedule.amounts,simulatePlan(inputs).yearlyData));
  if (inputs.conversionBridge || inputs.conversionMid || inputs.conversionFinal)
    choices.push(summarize('Manual settings',null,simulatePlan({...inputs,rothSchedule:null}).yearlyData));
  for (const rate of [12,22,24]) {
    for (const [window, eligible] of [
      ['before SS',age=>age<ss],
      ['all retirement',()=>true],
      ['65 onward',age=>age>=65],
    ]) {
      let rows = base;
      let amounts = {};
      // Recompute room as taxes, withdrawals and taxable benefits change.
      // Bound the iteration and exclude unresolved overshoots from ranking.
      for (let pass=0;pass<6;pass++) {
        const next = {};
        for (const r of rows) {
          if (r.age<inputs.retirementAge || !eligible(r.age) || r.ordinaryAfterDeduction == null) continue;
          const limit = getFederalTaxParams(r.year,inputs.inflation,inputs.filingStatus)
            .ordinaryBrackets.find(b=>b[2]===rate/100)[1];
          const room = (limit-r.ordinaryAfterDeduction)/factor(r);
          const actual = r.conversion/factor(r);
          const target = Math.floor((actual+room*(pass ? 0.75 : 1))/100)*100;
          if (target>0 && (r.k401>0 || actual>0)) next[r.age]=target;
        }
        if (JSON.stringify(next)===JSON.stringify(amounts)) break;
        amounts=next;
        rows=project(amounts);
      }
      const result=summarize(rate+'% · '+window,amounts,rows);
      if (rows.some(r=>r.conversion>0 && r.ordinaryAfterDeduction >
        getFederalTaxParams(r.year,inputs.inflation,inputs.filingStatus).ordinaryBrackets.find(b=>b[2]===rate/100)[1]+1))
        result.issues.push('Above bracket target');
      choices.push(result);
    }
  }
  const best = choices.filter(c=>!c.issues.length).sort((a,b)=>b.wealth-a.wealth)[0];
  return {choices,best};
}

// Only position the bars. Totals and deductions come from estateReport, including
// its floor of zero for what can be distributed when net assets are negative.
export function estateSteps(row) {
  const steps=[
    ['Portfolio after card debt',row.portfolio],
    ['Estimated tax on deferred funds',-row.deferredTax],
    ['Main home value',row.homeValue],
    ['Main mortgage',-row.mortgage],
    ['Additional property equity',row.otherEquity],
    ['Other installment debt',-row.otherDebt],
    ['Settlement costs',-row.costs],
    ['Net estate',row.net,true],
    ['Charitable gift',-row.charity],
    ['For beneficiaries',row.available,true],
  ];
  let running=0;
  const positions=steps.map(([label,value,total=false])=>{
    const start=total?0:running;
    running=start+value;
    return {label,value:value || 0,total,start,end:running};
  });
  const min=Math.min(0,...positions.map(s=>s.end));
  const max=Math.max(0,...positions.map(s=>s.end));
  const percent=amount=>100*amount/(max-min || 1);
  return positions.map(s=>({...s,
    left:percent(Math.min(s.start,s.end)-min),
    width:percent(Math.abs(s.value)),
    zero:percent(-min),
  }));
}

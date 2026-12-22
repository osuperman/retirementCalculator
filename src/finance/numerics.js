// Evaluation updates the withdrawal breakdown. Always finish on the exact
// probe whose cash flows are returned, including at a tax discontinuity.
export function solveTaxClosure(evaluate) {
  const first = evaluate(0);
  if (first.tax === 0) return {...first, converged:true, residual:0};
  let lo = 0, hi = Math.max(1,first.tax);
  for (let i=0; i<60 && evaluate(hi).tax>hi; i++) hi*=2;
  for (let i=0; i<80; i++) {
    const tax = (lo+hi)/2;
    if (tax === lo || tax === hi) break;
    const result = evaluate(tax);
    const residual = result.tax-tax;
    if (!Number.isFinite(residual)) return {...result,converged:false,residual};
    if (Math.abs(residual)<=.00001) return {...result,converged:true,residual};
    if (residual>0) lo=tax;
    else hi=tax;
  }
  // At a downward step, fund the smallest withdrawal that covers the
  // assessed tax. The caller sweeps actual proceeds less liability to cash.
  const result = evaluate(hi);
  const residual = result.tax-hi;
  return {...result, converged:Number.isFinite(residual) && residual<=.00001 && hi-lo<.01, residual};
}

export function provisionalRothLayers(layers, amount, year, taxFree = 0) {
  if (!layers) return null;
  const result={...layers,vintages:layers.vintages.map(v=>({...v}))};
  commitRothConversion(result,amount,year,taxFree);
  return result;
}

export function commitRothConversion(layers,amount,year,taxFree=0) {
  if (!layers || amount<=0) return;
  if (layers.firstYear==null && layers.knownEmpty) layers.firstYear=year;
  const vintage=layers.vintages.find(v=>v.year===year);
  const taxableAmount = Math.max(0,amount-taxFree);
  if (vintage) {vintage.taxableAmount=(vintage.taxableAmount ?? vintage.amount)+taxableAmount;vintage.amount+=amount;}
  else layers.vintages.push({year,amount,taxableAmount});
  layers.knownEmpty=false;
  layers.vintages.sort((a,b)=>a.year-b.year);
}

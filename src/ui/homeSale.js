import { fmtMoneyFull } from '../finance/engine.js';
import { yearLabel } from './yearLabels.js';

// Read the actual January deposit, including any forecast adjustment. A sale
// with nothing left over still ends home costs. A year outside the run is absent.
export function homeSaleFor(inputs,results,real=false) {
  const plan=inputs.mode==='couple' && inputs.couple ? inputs.couple.shared : inputs;
  if (!plan.saleYear || results.summary.calculationValid===false) return null;
  const rows=results.yearlyData;
  const row=rows.find(r=>r.year===plan.saleYear);
  const proceeds=row?.schedule?.proceeds;
  if (!Number.isFinite(proceeds)) return null;
  const factor=real ? (1+plan.inflation)**(row.year-rows[0].year) : 1;
  return {year:row.year,date:yearLabel(row.year,row),amount:proceeds/factor,real};
}

export const saleColumn='Home sale deposit';
export const saleColor='var(--chart-comparison)';
export const saleDash='7 3 2 3';
export function saleDetail(sale) {
  return fmtMoneyFull(sale.amount)+' added to your portfolio in January ('+(sale.real?'today’s':'future')+' dollars)';
}

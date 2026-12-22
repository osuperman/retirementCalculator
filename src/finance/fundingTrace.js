// Read-only records of the final withdrawal calculation, before balances grow.
// These values never feed back into account selection or tax calculations.
export function fundingAccount(key, label, available, used, required = 0, restriction = '') {
  return { key, label, available: Math.max(0, available), used: Math.max(0, used),
    required: Math.min(Math.max(0, available), Math.max(0, required)), restriction };
}

export function fundingOrder(strategy, preSs, couple = false, solve = {}) {
  const deferred = couple ? (solve.priority ?? ['primary401k','spouse401k','primaryIra','spouseIra']) : ['inherited','k401','ira'];
  const roth = couple ? (solve.rothOrder ?? ['primaryRoth','spouseRoth']) : ['roth'];
  const tail = couple ? ['primaryPlanRoth','spousePlanRoth','primaryTaxableHsa','spouseTaxableHsa'] : ['planRoth','taxableHsa'];
  let main;
  if (strategy === 'proportional') main = ['cash','taxable',...deferred];
  else if (strategy === 'cashLast') main = [...(preSs ? ['taxable',...deferred] : [...deferred,'taxable']),'cash'];
  else main = preSs ? ['cash','taxable',...deferred] : [...deferred,'taxable','cash'];
  return { main, roth, tail };
}

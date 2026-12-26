import { yearInText } from './yearLabels.js';
import { accountLabel } from './accountPalette.js';
const EPSILON = 0.01;
const STRATEGIES = {
  cashFirst: 'Cash first before Social Security',
  preserveReserve: 'Protect a cash reserve',
  cashLast: 'Cash only if required',
  proportional: 'Proportional withdrawals',
};

export function buildFundingExplanation(row) {
  const trace = row?.fundingTrace;
  if (!trace) return null;
  const income = trace.income.filter(([, amount]) => Math.abs(amount) > EPSILON);
  const incomeTotal = income.reduce((sum, [, amount]) => sum + amount, 0);
  const cost = trace.spending + trace.tax;
  const required = trace.accounts.filter(a => !['medical','scheduled'].includes(a.restriction))
    .reduce((sum, a) => sum + Math.min(a.required,a.used), 0);
  const scheduled = trace.accounts.filter(a => a.restriction === 'scheduled').reduce((sum,a) => sum+a.used,0);
  const medical = trace.accounts.filter(a => a.restriction === 'medical').reduce((sum,a) => sum+a.used,0);
  const withdrawn = trace.accounts.reduce((sum,a) => sum+a.used,0);
  const gap = Math.max(0,cost-incomeTotal-required-scheduled-medical);
  const labels = new Map(trace.accounts.map(({key,label}) => {
    if (key !== 'cash' && key !== 'taxable') return [key,label];
    const name = accountLabel(key);
    return [key,trace.couple ? 'Shared '+name.toLowerCase() : name];
  }));
  const accountOrder = [...trace.order.main,...trace.order.roth,...trace.order.tail];
  const accounts = [...trace.accounts].sort((a,b) => {
    const rank = key => accountOrder.includes(key) ? accountOrder.indexOf(key) : -1;
    return rank(a.key)-rank(b.key);
  }).map(account => {
    const used = account.used > EPSILON;
    const mandatoryUsed = Math.min(account.required,account.used);
    const additional = Math.max(0,account.used-mandatoryUsed);
    const reasons = [];
    let category = 'Preset priority';
    if (account.restriction === 'medical') {
      category = 'Eligible healthcare';
      reasons.push(used ? 'Applied to healthcare expenses classified as HSA-eligible in your settings.' : 'No eligible healthcare reimbursement was allocated to this account this year.');
    } else if (account.restriction === 'scheduled') {
      category = 'Your schedule';
      reasons.push(used ? 'Scheduled SEPP payment from the separately allocated account; already included in the IRA total elsewhere.' : 'No scheduled SEPP payment this year.');
    } else {
      if (mandatoryUsed > EPSILON) {
        category = 'Modeled requirement';
        reasons.push(account.key === 'inherited'
          ? row.inheritedFinalDistributionRequired ? `Final inherited-account payout is due in ${yearInText(row.inheritedFinalDistributionYear,row)}; the remaining account must be distributed.` : 'The inherited-account payout schedule requires a distribution this year.'
          : 'An account-specific required minimum distribution is due this year.');
      }
      if (additional > EPSILON || (used && !mandatoryUsed)) {
        if (account.key === 'cash' && (row.reserveUsed || 0) > EPSILON) {
          category = 'Your setting';
          reasons.push('Your last-resort option allows a draw below the protected reserve after the main order and Roth IRAs.');
        } else if (trace.order.tail.includes(account.key)) {
          reasons.push(account.key.toLowerCase().includes('hsa')
            ? 'Used for remaining costs after the other sources; this withdrawal is taxable in the model.'
            : 'Used after the main account order, Roth IRAs, and any permitted reserve access.');
        } else if (trace.strategy === 'proportional' && trace.order.main.includes(account.key)) {
          reasons.push('Supplies a balance-weighted share of the remaining gap after required distributions.');
        } else {
          const position = accountOrder.indexOf(account.key);
          const earlier = accountOrder.slice(0,position).map(key=>trace.accounts.find(a=>a.key===key));
          const earlierUsed = earlier.filter(a => a.used-Math.min(a.required,a.used) > EPSILON);
          reasons.push(earlierUsed.length
            ? `Used after ${earlierUsed.map(a=>labels.get(a.key)).join(', ')} because those sources did not cover the remaining gap.`
            : 'First available source in the preset order for the remaining gap.');
          if (account.used >= account.available-EPSILON && account.available>EPSILON) reasons.push('Its available balance is fully used this year.');
        }
      }
      if (!used) {
        if (account.restriction === 'working-plan') {
          reasons.push('Still working: this current-employer account is unavailable for discretionary withdrawals in the model.');
        } else if (account.restriction === 'working-roth') {
          reasons.push('The model excludes employer Roth withdrawals until this person reaches their retirement age.');
        } else if (account.restriction === 'hsa-age') {
          reasons.push('The model does not use HSA funds for other costs before age 65. Eligible healthcare is handled separately.');
        } else if (account.key === 'cash' && trace.cashBefore > EPSILON && account.available <= EPSILON && trace.reserve > 0) {
          reasons.push(trace.reserveAllowed ? 'Cash is within the reserve; last-resort access was not needed.' : 'Cash is within your protected reserve and cannot fund the gap.');
        } else if (account.available <= EPSILON) {
          reasons.push('No balance was available to this calculation after prior withdrawals and any conversion allocation.');
        } else {
          reasons.push((row.unmetCashFlow || 0)>1 || row.calculationValid === false
            ? 'No withdrawal was recorded from this available balance. Review the funding shortfall or provisional calculation before relying on this decision.'
            : 'Not needed: income, allocated healthcare, scheduled payments, or earlier withdrawals covered the need.');
        }
      }
      if (account.restriction === 'working-plan' && used) reasons.push('While still working, only the modeled required distribution is available from this current-employer plan.');
    }
    const before = trace.order.main.slice(0,trace.order.main.indexOf(account.key));
    const earlierAdditional = before.reduce((sum,key) => {
      const a=trace.accounts.find(item=>item.key===key);
      return sum+Math.max(0,a.used-Math.min(a.used,a.required)-(key==='cash' ? row.reserveUsed || 0 : 0));
    },0);
    const remainingBefore = trace.strategy !== 'proportional' && trace.order.main.includes(account.key) && additional > EPSILON && !(account.key==='cash' && row.reserveUsed>0)
      ? Math.max(0,gap-earlierAdditional) : null;
    return {...account, label:labels.get(account.key), category, mandatoryUsed, additional, reasons, remainingBefore};
  });
  const phase = trace.couple
    ? trace.preSs ? 'Neither spouse receives Social Security this year.' : 'At least one spouse receives Social Security this year.'
    : trace.preSs ? 'You receive no Social Security this year.' : 'You receive Social Security this year.';
  const surplus = (row.surplusToCash || 0)+(row.surplusToTaxable || 0);
  return {
    trace, accounts, income, incomeTotal, cost, required, scheduled, medical, withdrawn, gap,
    strategy: STRATEGIES[trace.strategy] ?? trace.strategy,
    phase, order: trace.order.main.map(key => labels.get(key)),
    rothOrder: trace.order.roth.map(key => labels.get(key)),
    surplus, surplusDestination:row.surplusToTaxable ? 'brokerage':'cash', shortfall: row.unmetCashFlow || 0,
    // Rounded annual fields may differ by a dollar from the unrounded trace.
    reconciliation: incomeTotal+withdrawn-cost-surplus+(row.unmetCashFlow || 0),
    provisional: row.calculationValid === false,
  };
}

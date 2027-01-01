import { fmtMoneyFull } from '../finance/engine.js';
import { yearInText, yearLabel } from './yearLabels.js';
import { withdrawalOrders } from '../finance/fieldLabels.js';
import { accountLabel } from './accountPalette.js';
const EPSILON = 0.01;
const accountList = new Intl.ListFormat('en-US');

export function withdrawalSummary(account, money, costsCovered) {
  const {label, remainingBefore, additional, mandatoryUsed} = account;
  if (remainingBefore == null) return '';
  // Required withdrawals have already reduced the amount needed at this step.
  const amount = mandatoryUsed > EPSILON ? `an additional ${money(additional)}` : money(additional);
  if (additional + EPSILON < remainingBefore) {
    return `Of the ${money(remainingBefore)} needed, ${amount} would come from ${label}.`;
  }
  const withdrawal = `Your plan would withdraw ${amount} from ${label}`;
  return costsCovered ? `${withdrawal} to cover the rest of the year’s costs.` : withdrawal + '.';
}

// Needs a budget, a finished calculation and every cost paid, within rounding.
export const isCovered = (model, { provisional, missingBudget }) => !missingBudget && !provisional && !model.provisional
  && model.cost > 0 && !model.shortfall && Math.abs(model.reconciliation) <= 2;

// What the closed row on Summary shows. A gap or an unfinished calculation stays in view.
export function fundingRow({ row, real, inflation, firstYear, provisional, missingBudget }) {
  const model = buildFundingExplanation(row);
  if (!model) return {value:'Choose a retirement year'};
  const shown = value => value/(real ? Math.pow(1+inflation,row.year-firstYear) : 1);
  const gap = model.shortfall > 0;
  const amount = shown(gap ? model.shortfall : model.cost);
  return {amount, role:gap ? 'gap' : 'out', value:fmtMoneyFull(amount)+(gap ? ' still needed' : isCovered(model,{provisional,missingBudget}) ? ' covered' : ' needed'), detail:yearLabel(row.year,row),
    check:(provisional || model.provisional) && 'Could change'};
}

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
    if (key !== 'cash' && key !== 'taxable' && key !== 'k401') return [key,label];
    const name = accountLabel(key);
    return [key,trace.couple ? 'Shared '+name.toLowerCase() : name];
  }));
  const accountOrder = [...trace.order.main,...trace.order.roth,...trace.order.tail];
  const accounts = [...trace.accounts].sort((a,b) => {
    const rank = key => accountOrder.includes(key) ? accountOrder.indexOf(key) : -1;
    return rank(a.key)-rank(b.key);
  }).map(account => {
    const label = labels.get(account.key);
    const used = account.used > EPSILON;
    const mandatoryUsed = Math.min(account.required,account.used);
    const additional = Math.max(0,account.used-mandatoryUsed);
    const reasons = [];
    let category = 'Based on your withdrawal order';
    if (account.restriction === 'medical') {
      category = 'Eligible healthcare';
      reasons.push(used
        ? `Your plan uses ${label} to pay costs marked as eligible in your healthcare settings.`
        : `Your plan projects no reimbursement from ${label} this year.`);
    } else if (account.restriction === 'scheduled') {
      category = 'Scheduled payment';
      reasons.push(used
        ? `Your plan includes the payment from ${label} in the total for IRA withdrawals.`
        : `Your plan shows no payment from ${label} this year.`);
    } else {
      if (mandatoryUsed > EPSILON) {
        category = 'Required withdrawal';
        reasons.push(account.key === 'inherited'
          ? row.inheritedFinalDistributionRequired ? `Final inherited-account payout is due in ${yearInText(row.inheritedFinalDistributionYear,row)}. Your plan withdraws the full remaining balance.` : 'The inherited-account payout schedule requires a distribution this year.'
          : `Your plan includes a required minimum distribution from ${label} this year.`);
      }
      if (additional > EPSILON || (used && !mandatoryUsed)) {
        if (account.key === 'cash' && (row.reserveUsed || 0) > EPSILON) {
          category = 'Cash reserve';
          reasons.push(`Your last-resort setting lets your plan use the protected reserve in ${label} after the main accounts and Roth IRAs.`);
        } else if (trace.order.tail.includes(account.key)) {
          reasons.push(account.key.toLowerCase().includes('hsa')
            ? `Your plan uses ${label} after other accounts and counts the withdrawal as taxable income.`
            : `Your plan uses ${label} after the main accounts, Roth IRAs and any available cash reserve.`);
        } else if (trace.strategy === 'proportional' && trace.order.main.includes(account.key)) {
          category = 'Proportional withdrawal';
          reasons.push(`Your plan bases the share withdrawn from ${label} on the available balance after required distributions.`);
        } else {
          const position = accountOrder.indexOf(account.key);
          const earlier = accountOrder.slice(0,position).map(key=>trace.accounts.find(a=>a.key===key));
          // Last-resort cash is drawn after Roth IRAs, outside the main order.
          const earlierUsed = earlier.filter(a => Math.min(a.used,a.available)-a.required > EPSILON);
          reasons.push(earlierUsed.length
            ? `Your plan uses ${label} after ${accountList.format(earlierUsed.map(a=>labels.get(a.key)))}.`
            : `${label} is the first available account in your withdrawal order.`);
          if (account.used >= account.available-EPSILON && account.available>EPSILON) reasons.push(`Your plan uses the full available balance in ${label} this year.`);
        }
      }
      if (!used) {
        if (account.restriction === 'working-plan') {
          reasons.push(`Your plan excludes optional withdrawals from ${label} while the account owner is still working.`);
        } else if (account.restriction === 'working-roth') {
          reasons.push(`Your plan excludes withdrawals from ${label} until the account owner retires.`);
        } else if (account.restriction === 'hsa-age') {
          reasons.push(`Your plan can use ${label} only once the account owner reaches age 65. Eligible healthcare costs are handled separately.`);
        } else if (account.key === 'cash' && trace.cashBefore > EPSILON && account.available <= EPSILON && trace.reserve > 0) {
          reasons.push(trace.reserveAllowed ? `Your plan didn’t need the cash reserve in ${label}.` : `Your protected reserve includes the full balance in ${label}.`);
        } else if (account.available <= EPSILON) {
          reasons.push(`${label} had no available balance after earlier withdrawals and Roth conversions.`);
        } else {
          reasons.push((row.unmetCashFlow || 0)>0 || row.calculationValid === false
            ? `Your plan shows no withdrawal from ${label}. Check the projected shortfall or calculation warning above.`
            : `Your plan needs no withdrawal from ${label} because income or other withdrawals cover the projected costs.`);
        }
      }
      if (account.restriction === 'working-plan' && used) reasons.push(`Only the required distribution from ${label} is available while the account owner is still working.`);
    }
    const before = trace.order.main.slice(0,trace.order.main.indexOf(account.key));
    const earlierAdditional = before.reduce((sum,key) => {
      const a=trace.accounts.find(item=>item.key===key);
      return sum+Math.max(0,a.used-Math.min(a.used,a.required)-(key==='cash' ? row.reserveUsed || 0 : 0));
    },0);
    const remainingBefore = trace.strategy !== 'proportional' && trace.order.main.includes(account.key) && additional > EPSILON && !(account.key==='cash' && row.reserveUsed>0)
      ? Math.max(0,gap-earlierAdditional) : null;
    return {...account, label, category, mandatoryUsed, additional, reasons, remainingBefore};
  });
  const phase = trace.couple
    ? trace.preSs ? 'Neither spouse receives Social Security this year.' : 'At least one spouse receives Social Security this year.'
    : trace.preSs ? 'You receive no Social Security this year.' : 'You receive Social Security this year.';
  const surplus = (row.surplusToCash || 0)+(row.surplusToTaxable || 0);
  return {
    trace, accounts, income, incomeTotal, cost, required, scheduled, medical, withdrawn, gap,
    strategy: withdrawalOrders[trace.strategy] ?? trace.strategy,
    phase, order: trace.order.main.map(key => labels.get(key)),
    rothOrder: trace.order.roth.map(key => labels.get(key)),
    surplus, surplusDestination:row.surplusToTaxable ? 'brokerage':'cash', shortfall: row.unmetCashFlow || 0,
    // Rounded annual fields may differ by a dollar from the unrounded trace.
    reconciliation: incomeTotal+withdrawn-cost-surplus+(row.unmetCashFlow || 0),
    provisional: row.calculationValid === false,
  };
}

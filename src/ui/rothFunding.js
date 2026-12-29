import { getDisplayInputs, simulatePlan } from '../finance/engine.js';
import { buildFundingExplanation } from './fundingModel.js';
import { hasRetirementSpending } from './planStories.js';
import { fundingAccountLabel } from './rothFundingLabels.js';

// Funding is traced only for the two plans being reviewed. A trace describes
// the entire year's bills and withdrawals, not an earmarked tax payment.
function fundingYears(plan, real) {
  const { inflation, projectionStartYear } = getDisplayInputs(plan);
  const projection = simulatePlan(plan, { explainFunding: true });
  const missingBudget = !hasRetirementSpending(plan, projection);
  const years = new Map();
  for (const row of projection.yearlyData) {
    const model = buildFundingExplanation(row);
    if (!model) continue; // Before retirement there is no withdrawal schedule.
    const { trace } = model;
    const factor = real ? (1 + inflation) ** (row.year - projectionStartYear) : 1;
    const withdrawals = model.accounts.map(({key, label, used, restriction}) => ({
      key, label: key === 'cash' ? (trace.couple ? 'Shared cash and savings accounts' : 'Cash and savings accounts')
        : key === 'taxable' ? (trace.couple ? 'Shared brokerage account' : 'Brokerage account')
        : fundingAccountLabel(plan,key,label),
      amount: used / factor, medicalOnly:restriction === 'medical',
    }));
    const cashTaken = withdrawals.find(a => a.key === 'cash').amount;
    const cashDeposit = model.surplusDestination === 'cash' ? trace.surplus / factor : 0;
    const cashBefore = trace.cashBefore / factor;
    const cashLeft = cashBefore - cashTaken + cashDeposit;
    years.set(row.year, {
      year: row.year, age: row.age, spouseAge: row.spouseAge,
      tax: trace.tax / factor, penalty: row.earlyPenalty / factor, medical: trace.healthcare / factor,
      otherSpending: (trace.spending - trace.healthcare) / factor,
      income: model.incomeTotal / factor, withdrawals, withdrawn: model.withdrawn / factor,
      surplus: trace.surplus / factor, surplusDestination: model.surplusDestination,
      cashBefore, cashTaken, cashDeposit, cashLeft,
      reserve: trace.reserve / factor, configuredReserve: trace.configuredReserve / factor,
      reserveUsed: row.reserveUsed / factor, margin: cashLeft - trace.reserve / factor,
      shortfall: model.shortfall / factor,
      reliable: !model.provisional && Math.abs(model.reconciliation) <= 2, missingBudget,
      order: trace.order.main.map((key,i)=>fundingAccountLabel(plan,key,model.order[i])),
      rothOrder: model.rothOrder, strategy: model.strategy,
      proportional: trace.strategy === 'proportional', cashFirst: trace.order.main[0] === 'cash' && trace.strategy !== 'proportional',
      reserveAllowed: trace.reserveAllowed,
      conversion: row.conversion / factor,
      transfers: transferSources(row, plan, factor),
    });
  }
  return years;
}

function transferSources(row, plan, factor) {
  const couple = plan.mode === 'couple';
  return (couple ? ['primary', 'spouse'] : ['individual']).flatMap(key => {
    const person = couple ? row.ownerDetails[key] : plan;
    const owner = couple ? person.name || (key === 'primary' ? 'Primary' : 'Spouse') : '';
    const total = couple ? person.conversion : row.conversion;
    const ira = couple ? row.iraConversion[key] : row.iraConversion;
    // The engine rounds each owner's combined transfer to whole dollars.
    const workplace = couple ? Math.max(0, total - Math.round(ira)) : row.planConversion;
    return [
      {owner, source: person.employerPlanLabel || '401(k)', amount: workplace / factor},
      {owner, source: 'Traditional IRA', amount: ira / factor},
    ].filter(item => item.amount > 0);
  });
}

export function reviewFunding(currentPlan, schedulePlan, real) {
  const current = fundingYears(currentPlan, real);
  const schedule = fundingYears(schedulePlan, real);
  const review = [];
  for (const [year, next] of schedule) {
    const before = current.get(year);
    if (!before) continue;
    const accounts = next.withdrawals.map(({key, label, amount, medicalOnly}) => {
      const previous = before.withdrawals.find(a => a.key === key).amount;
      return {key, label, before: previous, next: amount, delta: amount - previous, medicalOnly};
    });
    const movements = accounts.filter(item => Math.round(Math.abs(item.delta)));
    const tax = next.tax - before.tax;
    const medical = next.medical - before.medical;
    const surplus = next.surplus - before.surplus;
    const income = next.income - before.income;
    const spending = next.otherSpending - before.otherSpending;
    const reliable = before.reliable && next.reliable;
    // Only name a sole funding source when it accounts for the whole difference.
    // Never attribute a tax payment to a restricted healthcare withdrawal.
    const addedCosts = reliable && !next.missingBudget && !before.missingBudget && tax >= 0 && medical >= 0
      && tax + medical >= 0.5
      && [income, spending, next.shortfall, before.shortfall].every(n => Math.abs(n) < 0.5);
    let soleSource = null;
    if (addedCosts && movements.length === 1 && Math.abs(surplus) < 0.5
      && ['cash','taxable'].includes(movements[0].key) && Math.abs(movements[0].delta - tax - medical) < 0.5) {
      soleSource = movements[0].key;
    } else if (addedCosts && !movements.length && Math.abs(surplus + tax + medical) < 0.5) {
      soleSource = 'surplus';
    }
    // The extra sales can replace a reduction in cash withdrawals as well
    // as pay tax. Explain both sides only when the net amount reconciles.
    const net = movements.reduce((sum,a)=>sum+a.delta,0);
    const fromAccounts = addedCosts && Math.abs(surplus)<0.5 &&
      movements.some(a=>a.delta>0) && movements.every(a=>!a.medicalOnly) &&
      Math.abs(net-tax-medical)<0.5;
    review.push({year, before, next, accounts, movements, tax, medical, spending, income, surplus, reliable, soleSource, fromAccounts});
  }
  return review;
}

// Use the same whole-dollar precision as the ledger. In today's dollars
// a few cents can remain after the nominal reserve is rounded by the engine.
export function reserveStatus(next) {
  if (!(next.reserve > 0)) return 'off';
  return next.margin <= -0.5 ? 'below' : next.margin >= 0.5 ? 'above' : 'at';
}

export function reserveOutlook(rows) {
  if (!rows.length || reserveStatus(rows[0].next)==='off' ||
    rows.some(row=>!row.reliable || row.next.missingBudget)) return null;
  const index=rows.findIndex(({next})=>reserveStatus(next)!=='above');
  if (index<0) return {last:rows.at(-1)};
  const first=rows[index];
  // A later deposit can replenish cash. Do not assume a permanent switch
  // to another account, or that the reserve year has a conversion tax.
  const extra=rows.slice(index).find(row=>row.tax>=0.5 && reserveStatus(row.next)!=='above');
  const nearby=rows.slice(Math.max(0,index-2),index+2);
  return {first,nearby,extra};
}

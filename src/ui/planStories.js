import { fmtMoneyFull, getDisplayInputs, computeShortfallInfo } from '../finance/engine.js';
import { budgetAtAge } from '../finance/lifestyle.js';
import { yearLabel, yearSpan, yearInText } from './yearLabels.js';
import { cautionReasons } from './outlookModel.js';

const years = n => n === 1 ? '1 year' : n + ' years';
const dollars = real => real ? 'today’s dollars' : 'future dollars';

// New and older plans both store an unanswered annual budget as zero.
// Only an explicit confirmation in Spending gives that zero a meaning.
export function confirmedZeroSpending(plan) {
  return plan.baseExpenses === 0 && plan.retirementSpendingZeroConfirmed === true;
}

export function hasRetirementSpending(inputs, results) {
  // A medical surcharge or a one-time bill can make spending positive
  // even if the plan has no everyday budget in any retirement year.
  const plan = getDisplayInputs(inputs);
  if (confirmedZeroSpending(plan)) return true;
  if (!(plan.baseExpenses > 0)) return false;
  if (!plan.lifestyleBudget?.enabled) return true;
  if (results) return results.yearlyData.some(row => row.phase !== 'accumulation' && budgetAtAge(plan,row.age).amount > 0);
  // Setup reviews the working plan, even when a forecast is open.
  for (let age=Math.max(plan.currentAge,plan.retirementAge); age<=plan.planThroughAge; age++)
    if (budgetAtAge(plan,age).amount > 0) return true;
  return false;
}

function retirementTiming(inputs) {
  if (inputs.mode === 'couple') {
    const { primary, spouse } = inputs.couple;
    const when = person => person.currentAge > person.retirementAge
      ? 'already retired' : 'retiring at ' + person.retirementAge;
    if (primary.currentAge>primary.retirementAge && spouse.currentAge>spouse.retirementAge)
      return 'You’re both retired, so the projection starts with your current balances.';
    const first=primary.name && primary.name!=='Primary' ? primary.name : 'you';
    const second=spouse.name && spouse.name!=='Spouse' ? spouse.name : 'your spouse';
    return 'Your plan shows ' + first + ' ' + when(primary) + ' and ' + second + ' ' + when(spouse) + '.';
  }
  const remaining = inputs.retirementAge - inputs.currentAge;
  if (remaining < 0) return 'You’ve already retired, so the projection starts at age ' + inputs.currentAge + '.';
  if (remaining === 0) return 'Your plan puts retirement in the first year, at age ' + inputs.retirementAge + '.';
  return 'You’re planning to retire at ' + inputs.retirementAge + ' in ' + (inputs.projectionStartYear+remaining) + '.';
}

// Money in rows has already been adjusted by the dashboard for the selected dollar view.
export function retirementBrief({ inputs, rows, shortfall, results, real }) {
  const last = rows.at(-1);
  if (!last || !results.summary.calculationValid || results.summary.blocked) {
    return { text:'Let’s check the missing details before relying on this estimate.', page:'history', action:'See what needs attention' };
  }
  if (!hasRetirementSpending(inputs, results)) {
    return { text:'How much do you expect to spend in retirement? Add a budget to see how long your portfolio could last.', page:'lifestyle', action:'Review my budget' };
  }
  const intro = retirementTiming(inputs);
  const gap = rows.find(row => row.year === shortfall.firstShortfallYear);
  const basis = dollars(real);
  if (gap) {
    const missing = gap.unmetCashFlow > 0 && Number.isFinite(gap.unmetCashFlow)
      ? ' The projected gap that year is ' + fmtMoneyFull(gap.unmetCashFlow) + ' in ' + basis + '.' : '';
    const why = shortfall.protectedReserveCash > 0
      ? ' Part of your cash is set aside as a reserve. Check the withdrawal rules for that year.'
      : gap.total > 0 ? ' The plan still shows a positive portfolio value at year end. Look at which accounts can pay those bills.' : '';
    return { text:intro + ' The first year your plan can’t cover all your expenses is ' + yearInText(gap.year,gap) + '.' + missing + why,
      year:gap.year, page:'decisions', action:'Explore ways to close the gap' };
  }
  if (shortfall.status === 'danger' || !Number.isFinite(last.total)) {
    return { text:intro + ' Take a closer look at the yearly figures before deciding how much you can spend.', page:'years', action:'Review the yearly figures' };
  }
  const outcome = ' Under these assumptions, you could cover your expenses through ' + yearInText(last.year,last) +
    ' and finish with about ' + fmtMoneyFull(last.total) + ' in ' + basis + '.';
  if (shortfall.status === 'warning') {
    return { text:intro + outcome + ' ' + cautionReasons(shortfall).map(item=>item.text).join(' '),
      page:'stress', stress:'returns', action:'Try lower returns' };
  }
  const first = rows.find(row => row.phase !== 'accumulation');
  const ss = rows.find(row => row.ss > 0);
  if (first && ss && ss.year > first.year) {
    const note = ' You’d start drawing Social Security in ' + yearInText(ss.year,ss) +
      '. How would you cover expenses between ' + yearInText(first.year,first) + ' and then?';
    return { text:intro + outcome + note, year:first.year, page:'strategies', kind:'social', action:'Compare Social Security start dates' };
  }
  if (first && first.grossWithdrawal > 0 && Number.isFinite(first.grossWithdrawal)) {
    return { text:intro + outcome + ' In ' + yearInText(first.year,first) + ', you’d withdraw about ' + fmtMoneyFull(first.grossWithdrawal) +
      ' from your accounts in ' + basis + '.', year:first.year, page:'stress', stress:'expense', action:'Try an unexpected expense' };
  }
  return { text:intro + outcome, year:last.year, page:'risk', action:'See how different markets could affect me' };
}

function timingDifferences(a, b, label) {
  const couple = a.inputs.mode === 'couple';
  if (a.inputs.mode !== b.inputs.mode) return ['One plan covers a couple and the other covers one person. Their needs may differ.'];
  const lines = [];
  for (const key of couple ? ['primary','spouse'] : ['individual']) {
    const before = couple ? a.inputs.couple[key] : a.inputs;
    const after = couple ? b.inputs.couple[key] : b.inputs;
    const delta = after.retirementAge - before.retirementAge;
    if (delta && a.start === b.start && before.currentAge === after.currentAge &&
        Math.min(before.retirementAge,after.retirementAge) >= before.currentAge &&
        before.retirementMonth === after.retirementMonth) {
      const who = couple ? key === 'primary' ? 'the first person' : 'their spouse' : 'you';
      lines.push('In ' + label + ', ' + who + ' would retire ' + years(Math.abs(delta)) +
        (delta > 0 ? ' later' : ' earlier') + ', at ' + after.retirementAge + '.');
    }
  }
  return lines;
}

// Describe consequences without attributing them all to one choice or ranking plans.
export function comparisonStory(plans, report, target, real) {
  const a = plans[0];
  const b = plans[target];
  const label = 'Plan ' + 'ABCD'[target];
  if (!a || !b || a.issue || b.issue || !report) return [];
  const lines = timingDifferences(a, b, label);
  const period = report.samePeriod;
  const missing = [a,b].flatMap((plan,i) =>
    hasRetirementSpending(plan.inputs,plan.results) ? [] : [i ? label : 'Plan A']);
  if (missing.length) {
    return [...lines, 'Add retirement spending to ' + missing.join(' and ') + ' before judging how long the money could last.'];
  }
  if (!period) {
    return [...lines, 'Plan A covers ' + yearSpan(a.start,a.end,a.results) + ', while ' + label + ' covers ' +
      yearSpan(b.start,b.end,b.results) + '. Compare the same years before deciding which plan leaves you more.'];
  }
  const budget = Math.round(b.display.baseExpenses) - Math.round(a.display.baseExpenses);
  if (budget && !a.display.lifestyleBudget?.enabled && !b.display.lifestyleBudget?.enabled) {
    lines.push(label + ' sets aside ' + fmtMoneyFull(Math.abs(budget)) + (budget > 0 ? ' more' : ' less') +
      ' per year for everyday spending in today’s dollars, before healthcare.');
  }
  const risk = [a,b].map(plan => computeShortfallInfo(plan.results));
  if (risk.some(info => info.status === 'danger')) {
    const bill = (name,plan,info) => info.status !== 'danger' ? name + ' covers the bills through ' + yearLabel(plan.end,plan.results) :
      plan.gap ? name + ' first falls short in ' + yearLabel(plan.gap,plan.results) : name + ' can’t cover every expense';
    lines.push(bill('Plan A',a,risk[0]) + '. ' + bill(label,b,risk[1]) + '.');
  } else {
    const aEnd=yearLabel(a.end,a.results), bEnd=yearLabel(b.end,b.results);
    lines.push(aEnd===bEnd ? 'Both plans are projected to cover your expenses through ' + aEnd + '.'
      : 'Plan A could cover expenses through '+aEnd+'. '+label+' could cover them through '+bEnd+'.');
  }
  const net = report.bridge?.net;
  if (net) {
    lines.push(label + ' would leave ' + fmtMoneyFull(Math.abs(net)) + (net > 0 ? ' more' : ' less') +
      ' in your portfolio than Plan A in ' + dollars(real) + '.');
  } else if (net === 0) {
    lines.push('Both end with about the same amount in your portfolio.');
  }
  const tax = Math.round(report.taxes[target]) - Math.round(report.taxes[0]);
  if (tax) lines.push('Over those years, ' + label + ' also shows ' + fmtMoneyFull(Math.abs(tax)) +
    (tax > 0 ? ' more' : ' less') + ' in income taxes and penalties in ' + dollars(real) + '.');
  if (risk.some(info => info.status === 'danger')) lines.push('Check how much more you’d need in those years before comparing ending portfolio values.');
  return lines;
}

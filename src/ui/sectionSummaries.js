import { defaultRmdStartAge, fmtMoneyFull, PROJECTION_START_YEAR } from '../finance/engine.js';
import { scheduleLabel } from './rothOptions.js';
import { firstLifestyle } from '../finance/lifestyle.js';
import { confirmedZeroSpending } from './planStories.js';
import { accountSum, typesFor } from '../finance/accountList.js';
import { personName, withdrawalOrders } from '../finance/fieldLabels.js';
import { healthcareDates, healthcarePeriods, monthNames } from './healthcareDates.js';
import { HOME_COSTS, POLICY_DEFAULTS } from '../finance/policy.js';
import { migrateCashInheritance, missingInheritanceAmount } from '../finance/inheritances.js';
import { mortgageYear, propertyHousehold } from '../finance/propertyDebt.js';
import { isCommitment, loanTimeline } from '../finance/loanSchedule.js';
import { propertyMilestones } from './propertyMilestones.js';
import { yearInText, yearLabel } from './yearLabels.js';

// These groups follow the fields in the form. The review model alone decides
// whether an item exists and whether it blocks a calculation.
export const reviewSections = {
  start: ['projectionStartYear'],
  working: ['workingExpenses', 'workingBudgetVersion'],
  survivor: ['survivorBaseExpenses'],
  healthcare: ['healthcarePre65', 'healthcarePost65'],
  healthcareHelp: ['hsaQualifiedExpenses', 'hsaQualifiedPremiums', 'acaEligible', 'acaAnnualPremium', 'acaBenchmarkPremium'],
  income: ['salaryIncome'],
  additional: ['iraRothEligible', 'contribRothIra', 'seppRateCeiling'],
  inheritances: ['inheritanceAmount'],
  inheritedAccount: ['inheritedEligibleBeneficiary'],
  debts: ['debtAnnualPayment'],
  required: ['rmdStartAge'],
  retirementAccounts: ['currentEmployerPlan', 'rothFirstContributionYear', 'roth401kFirstYear', 'priorEmployerWages',
    'rothCatchupAvailable', 'birthDate', 'seppStartDate', 'seppAccountAmount', 'seppAnnualPayment', 'seppRecaptureTax', 'seppRecaptureInterest'],
  hsa: ['hsaCoverage'],
  socialSecurityDetails: ['ssMonthlyEarnings', 'ssIncludesSpousal'],
  survivorBenefits: ['spouseInheritance', 'pensionSurvivorFraction', 'deathYear', 'survivorSsAnnual'],
  medicareIncome: ['historicalMagi'],
};

export function sectionReviews(items, section, owner) {
  const fields = [section].flat().flatMap(key=>reviewSections[key]);
  return items.filter(item => item.targets.some(target =>
    (!owner || target.owner === owner) && target.fields.some(field => fields.includes(field))));
}

export function sectionCheck(items, section, owner) {
  return reviewCaption(sectionReviews(items, section, owner));
}

export function reviewTopics(items) {
  const topics=items.slice(0,2).map(item=>{
    const name=item.targets?.length===1 && item.targets[0].name;
    return (item.topic || item.title || item.action) + (name ? ' ('+name+')' : '');
  });
  return topics.join(', ') + (items.length>2 ? ' and '+(items.length-2)+' more' : '');
}

export function reviewCaption(matches) {
  if (!matches.length) return '';
  const [first] = matches;
  return (first.blocking ? 'Must fix: ' : '') + (first.title || first.action) + (matches.length>1 ? ' + '+(matches.length-1)+' more' : '');
}

export function rothSummary(person) {
  const { conversionBridge, conversionMid, conversionFinal, rothSchedule } = person;
  const none = { value: 'No conversions planned' };
  if (!rothSchedule?.amounts)
    return conversionBridge || conversionMid || conversionFinal ? { value: 'Amounts by age' } : none;

  // A saved schedule replaces the age bands even when every target is zero.
  const amount = Object.values(rothSchedule.amounts).find(target => target > 0);
  if (!amount) return none;
  const name = rothSchedule.name?.trim();
  if (!name) return { value: 'Yearly schedule' };
  if (name === 'Custom schedule' || name === 'Open plan') return { value: name };
  const value = scheduleLabel({ name });
  return value.includes(fmtMoneyFull(amount)) ? { value, amount, role: 'transfer' } : { value };
}

export function advancedTaxSummary(person, shared = person) {
  const standard = Number.isFinite(person.currentAge)
    ? defaultRmdStartAge(person.currentAge, shared.projectionStartYear ?? PROJECTION_START_YEAR) : null;
  const age = person.rmdStartAge ?? standard;
  if (age == null) return { value: 'Not entered' };
  return {
    value: 'Withdrawals required from age ' + age,
    detail: person.rmdOverride || age !== standard ? 'You changed this' : 'Age set by law',
  };
}

export function personTaxSummary(person, shared) {
  return { ...rothSummary(person), detail: advancedTaxSummary(person, shared).value };
}

export function taxReturnSummary({ householdSize }) {
  if (householdSize == null) return { value: 'Not entered' };
  return { value: householdSize === 1 ? '1 person' : householdSize + ' people' };
}

export function retirementAccountsSummary({ rothFirstContributionYear, rothConversions, useSepp }) {
  const moves = rothConversions?.length ?? 0;
  return {
    value: rothFirstContributionYear ? 'Roth IRA since ' + rothFirstContributionYear : 'Roth start year not entered',
    detail: [moves && (moves === 1 ? '1 past Roth move' : moves + ' past Roth moves'),
      useSepp && (moves ? 'fixed' : 'Fixed') + ' early payments'].filter(Boolean).join(', ') || undefined,
  };
}

const hsaPlans = { none: 'Can’t add to an HSA', self: 'Plan for one person', family: 'Family plan' };
export function hsaSummary({ hsaCoverage, hsaEligibleMonths }) {
  const value = hsaPlans[hsaCoverage];
  if (!value) return { value: 'Not entered' };
  return { value, detail: hsaCoverage === 'none' ? undefined : (hsaEligibleMonths ?? 12) + ' eligible months a year' };
}

export function socialSecurityDetailsSummary({ ssIncome, ssClaimMonth }) {
  return { value: ssIncome > 0 ? 'Starts in ' + monthNames[(ssClaimMonth || 1) - 1] : 'No benefit entered' };
}

export function survivorSummary(person) {
  const benefit = person.survivorSsAnnual != null ? fmtMoneyFull(person.survivorSsAnnual) + ' a year in survivor benefits' : undefined;
  if (person.deathYear == null) return benefit ? { value: benefit, amount: person.survivorSsAnnual, role: 'in' } : { value: 'Not entered' };
  return { value: 'Dies in ' + yearInText(person.deathYear, person), detail: benefit, detailAmount: person.survivorSsAnnual, role: 'in' };
}

export function medicareIncomeSummary({ taxableOrdinaryYield, historicalMagi }) {
  const years = Object.keys(historicalMagi ?? {}).sort();
  return {
    value: percent(taxableOrdinaryYield || 0) + ' interest and dividends',
    detail: years.length ? 'Past income entered for ' + years.join(' and ') : 'Past income not entered',
  };
}

export function annualSummary(amount) {
  if (!Number.isFinite(amount)) return { value: 'Not entered' };
  return { value: fmtMoneyFull(amount) + ' a year', amount, detail: 'In today’s dollars' };
}

export function workingSummary(plan, beforeRetirement) {
  const summary = beforeRetirement ? annualSummary(plan.workingExpenses)
    : plan.workingExpenses != null || plan.workingContribution == null
      ? { value: 'As much as the bills need' } : annualSummary(plan.workingContribution);
  return summary;
}

export function retirementSummary(plan) {
  if (confirmedZeroSpending(plan)) return annualSummary(0);
  // A category schedule can legitimately start at $0 and begin spending later.
  if (!plan.baseExpenses) return annualSummary(null);
  if (plan.lifestyleBudget?.enabled)
    return { ...annualSummary(firstLifestyle(plan)), detail: 'From categories, at the start' };
  return annualSummary(plan.baseExpenses);
}

export { personName };

function healthPeriods(inputs, person) {
  const periods = healthcarePeriods(inputs, person);
  if (!periods) return [{ text: 'Check ages and Medicare dates' }];
  if (!periods.length) return [{ text: 'No retired months in this plan' }];
  if (periods.every(period => period.amount == null)) return [{ text: 'Not entered' }];
  return periods.map(({amount, label}) => ({
    amount, text: (amount != null ? fmtMoneyFull(amount) + ' a year' : 'Not entered') + ' ' + label,
  }));
}

// The list has room for one line, so give the first amount each person pays.
function bothHealthCosts(inputs) {
  const amounts = ['primary', 'spouse'].map(owner => healthPeriods(inputs, inputs.couple[owner])[0].amount);
  const missing = ['primary', 'spouse'].filter((owner, i) => amounts[i] == null);
  if (missing.length === 2) return { brief: 'Not entered' };
  if (missing.length) return { brief: 'Not entered for ' + personName(inputs, missing[0]) };
  return { brief: amounts.map(fmtMoneyFull).join(' and ') + ' a year', briefAmount: amounts };
}

export function healthcareSummary(inputs) {
  if (inputs.mode !== 'couple') {
    const [first, second] = healthPeriods(inputs, inputs);
    return { value: first.text, amount: first.amount, detail: second?.text, detailAmount: second?.amount };
  }
  const lines = ['primary', 'spouse'].map(owner => {
    const periods = healthPeriods(inputs, inputs.couple[owner]);
    const name = personName(inputs, owner);
    const costs = periods.length === 2
      ? (periods[0].amount != null ? fmtMoneyFull(periods[0].amount) : 'Not entered') + ' before, ' +
        (periods[1].amount != null ? fmtMoneyFull(periods[1].amount) : 'not entered') + ' with Medicare (yearly)'
      : periods[0].text;
    return { text: name + ': ' + costs, amounts: periods.map(item => item.amount) };
  });
  return { value: lines[0].text, amount: lines[0].amounts, detail: lines[1].text, detailAmount: lines[1].amounts, ...bothHealthCosts(inputs) };
}

// When Medicare starts, for the list. The open section adds who it is for.
export function medicareSummary(inputs) {
  const couple = inputs.mode === 'couple';
  const starts = (couple ? ['primary', 'spouse'] : ['individual']).map(owner =>
    healthcareDates(inputs, couple ? inputs.couple[owner] : inputs)?.enrollment.replace(/ \(.*/, ''));
  if (starts.some(start => !start)) return { value: 'Check your ages and dates' };
  return { value: starts.join(' and ') };
}

export function hsaPaymentsSummary(people) {
  if (people.every(person => person.useHsaPayments === false)) return { value: 'Off' };
  const amount = people.reduce((sum, person) => person.useHsaPayments === false ? sum
    : sum + (person.hsaQualifiedExpenses || 0) + (person.hsaQualifiedPremiums || 0), 0);
  return amount ? { value: 'Up to ' + fmtMoneyFull(amount) + ' a year', amount, role: 'transfer' } : { value: 'Not entered' };
}

// Supply the table and the closed row from the very same entries.
export function contributionEntries(inputs, first) {
  const couple = inputs.mode === 'couple';
  const owners = couple ? ['primary', 'spouse'] : ['individual'];
  const entries = owners.flatMap(owner => {
    const person = couple ? inputs.couple[owner] : inputs;
    const amounts = couple ? first.ownerDetails?.[owner] : first;
    const name = couple ? personName(inputs, owner) + ': ' : '';
    return [
      [name + (person.employerPlanLabel || 'Workplace plan'), person.contrib401k, amounts?.contribution401kApplied],
      [name + 'Employer match', person.contribMatch, amounts?.contributionMatchApplied],
      [name + 'HSA', person.contribHsa, amounts?.contributionHsaApplied],
    ];
  });
  if (first.additionalSavingsRequested > 0 || first.additionalSavings > 0)
    entries.push(['Additional IRA and brokerage contributions', first.additionalSavingsRequested, first.additionalSavings]);
  return entries;
}

export function contributionsSummary(entries) {
  const total = index => entries.reduce((sum, entry) => sum + (entry[index] || 0), 0);
  const counted = total(2), entered = total(1);
  return { value: fmtMoneyFull(counted) + ' of ' + fmtMoneyFull(entered), amount: [counted, entered], role: 'transfer' };
}

export function budgetSummary(row) {
  return { value: yearLabel(row.year, row) };
}

const percent = rate => Number((rate * 100).toFixed(6)) + '%';

export function householdSummary(inputs) {
  return { value: inputs.mode === 'couple' ? 'Couple' : 'Individual' };
}

export function agesSummary({ currentAge, retirementAge, planThroughAge }) {
  const retirement = currentAge > retirementAge ? 'retired at ' : 'retiring at ';
  return {
    value: currentAge == null ? 'Not entered' : 'Age ' + currentAge +
      (retirementAge == null ? '' : ', ' + retirement + retirementAge),
    detail: planThroughAge == null ? undefined : 'Plan runs through age ' + planThroughAge,
  };
}

export function growthSummary({ preReturn, postReturn, inflation }) {
  const rates = [];
  if (preReturn != null) rates.push(percent(preReturn) + ' before retirement');
  if (postReturn != null) rates.push(percent(postReturn) + (rates.length ? ' after' : ' after retirement'));
  return {
    value: rates.join(', ') || 'Not entered',
    detail: inflation == null ? undefined : 'Inflation ' + percent(inflation) + ' a year',
  };
}

export function pensionSummary({ pensionIncome, pensionStartAge }) {
  if (pensionIncome == null) return { value: 'Not entered' };
  if (!pensionIncome) return { value: 'No pension' };
  const start = pensionStartAge == null ? '' : ' from age ' + pensionStartAge;
  return { value: fmtMoneyFull(pensionIncome) + ' a year' + start, amount: pensionIncome, role: 'in' };
}

export function paySummary({ salaryIncome, salaryConfirmed, partTimeIncome }) {
  const partTime = partTimeIncome > 0 ? fmtMoneyFull(partTimeIncome) + ' a year part-time' : undefined;
  if (salaryIncome > 0 || (salaryConfirmed && salaryIncome === 0))
    return { value: fmtMoneyFull(salaryIncome) + ' yearly salary', amount: salaryIncome, detail: partTime, detailAmount: partTimeIncome, role: 'in' };
  return { value: partTime || 'Not entered', amount: partTimeIncome, role: 'in' };
}

// The field holds the full-retirement-age amount. Claiming at a different age can
// change the payment, so never describe this as the amount paid then.
export function socialSecuritySummary({ ssIncome, ssAge }) {
  if (!(ssIncome > 0)) return { value: 'Not entered' };
  return {
    value: fmtMoneyFull(ssIncome) + ' a year at full retirement age', amount: ssIncome, role: 'in',
    detail: ssAge == null ? undefined : 'Start age ' + ssAge,
  };
}

export function annualHomeBills(plan) {
  const bills = HOME_COSTS.filter(key => plan[key] != null);
  return bills.length ? bills.reduce((sum, key) => sum + plan[key], 0) : null;
}

export function homeSummary(inputs) {
  const plan = propertyHousehold(inputs);
  const { monthlyRent, rentStartYear, mortgageBalance, mortgageApr, mortgageMonths, saleYear } = plan;
  const annual = annualHomeBills(plan);
  const monthly = mortgageYear(mortgageBalance, mortgageApr ?? 0, mortgageMonths, 0, 1).payment;
  const mortgage = monthly > 0 ? fmtMoneyFull(monthly) + ' a month mortgage'
    : mortgageBalance > 0 ? fmtMoneyFull(mortgageBalance) + ' mortgage balance' : '';
  const costs = annual != null ? fmtMoneyFull(annual) + ' a year in home bills' : '';
  const sale = saleYear ? 'Home sale in ' + yearInText(saleYear, inputs) : '';
  if (monthlyRent != null) {
    // Name the year only when rent is still ahead, so it never reads as a cost paid today.
    const later = rentStartYear > (plan.projectionStartYear ?? PROJECTION_START_YEAR);
    return {
      value: fmtMoneyFull(monthlyRent) + ' a month rent' + (later ? ' from ' + yearInText(rentStartYear, inputs) : ''), amount: monthlyRent,
      detail: [mortgage, costs].filter(Boolean).join(', ') || sale,
      detailAmount: [monthly, annual],
    };
  }
  if (mortgage) return { value: mortgage, amount: monthly, detail: costs || sale, detailAmount: annual };
  if (costs) return { value: costs, amount: annual, detail: sale };
  return { value: sale || 'No home costs entered' };
}

export function propertiesSummary(inputs) {
  const properties = propertyHousehold(inputs).propertyDebt?.properties ?? [];
  if (!properties.length) return { value: 'None added' };
  const names = properties.map(item => item.name).join(', ');
  return {
    value: properties.length === 1 ? '1 property' : properties.length + ' properties',
    detail: names.length <= 45 ? names : undefined,
  };
}

export function debtsSummary(inputs, results) {
  const { propertyDebt, creditCardDebt, projectionStartYear } = propertyHousehold(inputs);
  const debts = propertyDebt?.debts ?? [];
  const cards = creditCardDebt > 0 ? fmtMoneyFull(creditCardDebt) + ' on credit cards' : '';
  if (!debts.length) return { value: cards || 'None added' };

  // Match DebtSummary's definition of what is owed now. A dated loan
  // records the original financing, and leases and support are payments.
  const loans = debts.filter(item => !isCommitment(item.kind));
  const current = loans.filter(item => item.startYear == null);
  const balance = current.reduce((sum, item) => sum + item.balance, creditCardDebt || 0);
  const label = loans.length === 1 ? '1 loan' : loans.length + ' loans';
  const commitments = debts.length - loans.length;
  const payments = commitments === 1 ? '1 payment plan' : commitments + ' payment plans';
  if (!loans.length) return { value: cards || payments, detail: cards ? payments : undefined };
  const value = balance ? label + ', ' + fmtMoneyFull(balance) + ' owed now' : label;
  if (commitments) return { value, detail: payments };
  if (loans.length !== 1 || cards) return { value, detail: cards };

  const loan = loans[0];
  if (loan.startYear != null) return {
    value: label + ', ' + fmtMoneyFull(loan.balance) + ' financed',
    detail: 'Start year ' + yearInText(loan.startYear, inputs),
  };
  if (results?.summary?.calculationValid === false) return { value };
  const start = projectionStartYear ?? PROJECTION_START_YEAR;
  const [{ months }] = loanTimeline(propertyDebt, start);
  if (!months.length) return { value };
  const item = { ...loan, months: months.length };
  const [payoff] = propertyMilestones([{ list: 'debts', item }], start, Infinity);
  if (!payoff) return { value };
  const [end] = payoff;
  const first = months[0].payment;
  const regular = months.slice(0, -1).every(m => Math.round(m.payment) === Math.round(first));
  const payment = months.length > 1 && regular && first > 0 ? ' a month' : ' in month 1';
  return { value, detail: fmtMoneyFull(first) + payment + ', ends in ' + yearInText(end, inputs), detailAmount: first };
}

export function careSummary(inputs) {
  const { expenseAmount, expenseYear, careCost, careYear, careYears, healthInflation } = propertyHousehold(inputs);
  const oneTime = expenseAmount != null ? fmtMoneyFull(expenseAmount) + ' one-time cost' : '';
  const care = careCost != null ? fmtMoneyFull(careCost) + ' a year for care' : '';
  const start = careYear && careCost > 0 && careYears > 0 ? 'Care costs from ' + yearInText(careYear, inputs) : '';
  if (oneTime) return {
    value: oneTime + (expenseYear ? ' in ' + yearInText(expenseYear, inputs) : ''), amount: expenseAmount,
    detail: start || care || 'No care costs added', detailAmount: start ? undefined : careCost,
  };
  if (care) return { value: care, amount: careCost, detail: start };
  if (expenseYear || careYear || careYears) return { value: 'Not entered' };
  if (healthInflation != null) return { value: 'Health costs rise ' + percent(healthInflation) + ' a year' };
  return { value: 'None added' };
}

export function movingSummary(inputs) {
  const { moveYear, destinationRate, annualQcd, spouseQcd, withholding } = propertyHousehold(inputs);
  const rate = destinationRate != null ? percent(destinationRate) + ' tax rate in the new state' : '';
  const gifts = annualQcd != null || (inputs.mode === 'couple' && spouseQcd != null)
    ? (annualQcd ?? 0) + (inputs.mode === 'couple' ? spouseQcd ?? 0 : 0) : null;
  const gift = gifts != null ? fmtMoneyFull(gifts) + ' a year in IRA gifts' : '';
  const tax = withholding != null ? fmtMoneyFull(withholding) + ' a year withheld' : '';
  if (moveYear) return {
    value: 'Moving in ' + yearInText(moveYear, inputs), detail: rate || gift || tax,
    detailAmount: rate ? undefined : gifts ?? withholding,
  };
  if (gift) return { value: gift, amount: gifts, detail: tax || rate, detailAmount: withholding };
  if (tax) return { value: tax, amount: withholding, detail: rate };
  return { value: rate || 'Not entered' };
}

export const inheritanceShare = entry => entry.amount * entry.share / 100;

// Both sections share one review rule. Only connect it to a section that
// actually contains an included entry with a missing amount.
export function inheritanceSummary(plan, calendar = plan, retirement = false) {
  const entries = (migrateCashInheritance(plan).inheritances ?? [])
    .filter(entry => (entry.kind === 'retirement') === retirement);
  const included = entries.filter(entry => entry.included);
  const held = retirement && calendar.mode !== 'couple' ? plan.balanceInherited || 0 : 0;
  const excluded = entries.length - included.length;
  const count = included.length + (held > 0 ? 1 : 0);
  const detail = excluded ? excluded + ' excluded' : undefined;
  if (!count) return { value: excluded ? 'None included' : 'None added', detail };
  const missing = included.some(missingInheritanceAmount);
  const section = held ? (missing ? ['inheritances','inheritedAccount'] : 'inheritedAccount') : missing ? 'inheritances' : undefined;
  const amount = included.reduce((sum, entry) => sum + inheritanceShare(entry), held);
  const start = plan.projectionStartYear ?? PROJECTION_START_YEAR;
  if (count > 1) {
    const label = count + (retirement ? ' accounts' : ' inheritances');
    if (missing) return { value: label, detail: 'Amount not entered', section };
    if (included.some(entry => !entry.date)) return { value: label, detail: 'Date not entered' };
    // Keep future account amounts separate from balances already held.
    const future = included.filter(entry => Number(entry.date.slice(0, 4)) >= start);
    if (retirement && future.length && future.length < count) {
      const later = future.reduce((sum, entry) => sum + inheritanceShare(entry), 0);
      return { value: label, detail: fmtMoneyFull(amount - later) + ' at the start, ' + fmtMoneyFull(later) + ' later' };
    }
    return { value: label + ', ' + fmtMoneyFull(amount) + ' total', detail };
  }
  if (held) return { value: fmtMoneyFull(held), detail };
  const [entry] = included;
  const year = Number(entry.date.slice(0, 4));
  const when = !year ? '' : year < start && entry.kind !== 'cash'
    ? ' at the start' : ' in ' + yearInText(year, calendar);
  const owner = retirement && calendar.mode === 'couple' ? personName(calendar, entry.owner) : null;
  return {
    value: missing ? 'Not entered' : fmtMoneyFull(amount) + when,
    detail: owner || (!year && !missing ? 'Date not entered' : detail), section,
    ...(entry.kind === 'cash' && !missing ? { amount, role: 'in' } : {}),
  };
}

function spendsLess(plan) {
  return plan.flexibleSpending !== false && (plan.flexibleCutRate ?? POLICY_DEFAULTS.flexibleCutRate) > 0;
}

export function marketSummary(plan) {
  return { value: spendsLess(plan) ? 'Spends less after a bad year' : 'Spending stays the same' };
}

export function cutsSummary(inputs) {
  const plan = propertyHousehold(inputs);
  const { ssReductionRate, ssReductionYear } = plan;
  const benefit = ssReductionRate > 0 ? percent(ssReductionRate) + ' Social Security cut' +
    (ssReductionYear ? ' from ' + yearInText(ssReductionYear, inputs) : ', year not entered') : 'No Social Security cut';
  if (!spendsLess(plan)) return { value: benefit };
  const cut = percent(plan.flexibleCutRate ?? POLICY_DEFAULTS.flexibleCutRate);
  const trigger = percent(plan.flexibleTriggerRate ?? POLICY_DEFAULTS.flexibleTriggerRate);
  return { value: cut + ' spending cut after a drop over ' + trigger, detail: benefit };
}

const stockAccounts = {
  taxableStockWeight: 'Brokerage', employerStockWeight: 'Workplace plan',
  iraStockWeight: 'Traditional IRA', rothStockWeight: 'Roth accounts', hsaStockWeight: 'HSA',
};

export function feesSummary(inputs) {
  const plan = propertyHousehold(inputs);
  const fees = plan.investmentFee != null ? percent(plan.investmentFee) + ' a year in fees' : '';
  const keys = Object.keys(stockAccounts).filter(key => plan[key] != null);
  if (!keys.length) return { value: fees || 'Not entered' };
  const shares = keys.map(key => plan[key]);
  const low = Math.min(...shares), high = Math.max(...shares);
  const range = low === high ? percent(low) : percent(low) + '–' + percent(high);
  const scope = keys.length === 1 ? stockAccounts[keys[0]] : keys.length + ' accounts';
  const stocks = scope + ', ' + range + ' in stocks';
  return fees ? { value: fees, detail: stocks } : { value: stocks };
}

// Use the same three entered amounts as the workplace fields, before limits.
const workplaceTotal = person => (person.contrib401k ?? 0) + (person.contribMatch ?? 0) + (person.contribHsa ?? 0);

// `shared` covers cash and brokerage. Anyone else covers a person's retirement accounts and HSA.
export function balancesSummary(plan, owner) {
  let total = 0, count = 0;
  for (const { field } of typesFor(owner === 'shared' ? 'shared' : 'primary')) {
    const rows = plan.accountList?.[field] ?? [];
    // Named accounts replace the combined entry, including named $0 accounts.
    // If an older list disagrees with the plan, keep the actual plan balance.
    const balance = plan[field] ?? accountSum(rows);
    total += balance;
    count += rows.length || (balance > 0 ? 1 : 0);
  }
  if (!count) return { value: 'Not entered' };
  return { value: fmtMoneyFull(total) + ' total', detail: count === 1 ? '1 account' : count + ' accounts' };
}

export function reserveSummary(plan) {
  const strategy = Object.hasOwn(withdrawalOrders, plan.cashStrategy) ? plan.cashStrategy : 'cashFirst';
  const reserve = strategy !== 'cashFirst' && plan.cashReserveFloor > 0;
  return {
    value: withdrawalOrders[strategy],
    detail: reserve ? fmtMoneyFull(plan.cashReserveFloor) + ' cash reserve' : 'No cash reserve',
  };
}

export function workplaceSummary(inputs) {
  const amount = workplaceTotal(inputs);
  if (!amount) return { value: 'Not entered' };
  return {
    value: fmtMoneyFull(amount) + ' a year', amount, role: 'transfer',
    detail: inputs.contribMatch > 0 ? 'Includes ' + fmtMoneyFull(inputs.contribMatch) + ' employer match' : undefined,
    detailAmount: inputs.contribMatch,
  };
}

// One person's IRA and brokerage contributions, before any projected limits.
export function additionalSummary(person) {
  const amount = (person.contribTradIra ?? 0) + (person.contribRothIra ?? 0) + (person.contribTaxable ?? 0);
  return amount ? { value: fmtMoneyFull(amount) + ' a year', amount, role: 'transfer' } : { value: 'No additional contributions' };
}

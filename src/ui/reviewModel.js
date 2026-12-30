import { personName } from '../finance/fieldLabels.js';

// These mappings route existing engine notices; they do not decide validity or
// reproduce eligibility rules. Unrecognized notices remain visible and actionable.
export const rules = [
  ['Money in a past employer’s plan', ['currentEmployerPlan'], 'early-withdrawal penalties', 'Check your work plan'],
  ['The year you first put money in a Roth IRA', ['rothFirstContributionYear'], 'tax on Roth withdrawals', 'Enter the year'],
  ['The year you first put Roth money in your work plan', ['roth401kFirstYear'], 'tax on Roth withdrawals from your work plan', 'Enter the year'],
  ['What this employer paid you last year', ['priorEmployerWages', 'rothCatchupAvailable'], 'catch-up contributions after age 50', 'Enter last year’s pay'],
  ['Your HSA health plan', ['hsaCoverage'], 'your HSA contributions', 'Choose your health plan'],
  ['Healthcare costs before Medicare are missing', ['healthcarePre65'], 'your expenses before Medicare', 'Enter costs before Medicare'],
  ['Healthcare costs with Medicare are missing', ['healthcarePost65'], 'your expenses with Medicare', 'Enter costs with Medicare'],
  ['The health costs your HSA can pay', ['hsaQualifiedExpenses', 'hsaQualifiedPremiums', 'hsaPremiumType'], 'tax-free use of your HSA', 'Enter health costs'],
  ['Early payments (SEPP) need', ['birthDate', 'seppStartDate', 'seppAccountAmount'], 'early-withdrawal penalties', 'Fill in the missing details'],
    ['New early payments (SEPP) must start', ['seppStartDate', 'birthDate'], 'early-withdrawal penalties', 'Check the dates'],
  ['Your early payments (SEPP) have already started', ['seppAnnualPayment'], 'your early payments', 'Enter the yearly payment'],
  ['The tax or interest you owe for changing', ['seppRecaptureTax', 'seppRecaptureInterest'], 'taxes you owe', 'Enter the amounts'],
  ['Choose what happens to this person’s retirement accounts', ['spouseInheritance'], 'assets left for the surviving spouse', 'Choose what happens'],
  ['The share of the pension', ['pensionSurvivorFraction'], 'income for the surviving spouse', 'Enter the share'],
  ['Early payments (SEPP) follow different rules', ['seppStartDate', 'deathYear'], 'withdrawals in the year of death', 'Check the dates'],
  ['The survivor benefit from Social Security', ['survivorSsAnnual'], 'income for the surviving spouse', 'Enter the benefit'],
  ['This person dies before they retire', ['deathYear'], 'the years before retirement', 'Check the year of death'],
  ['Working while you get Social Security', ['ssMonthlyEarnings'], 'your Social Security payments', 'Enter pay by month'],
    ['Your salary is missing', ['salaryIncome'], 'your workplace contributions', 'Enter your salary'],
  ['Your yearly Roth IRA contributions are not counted', ['contribRothIra'], 'your Roth IRA contributions', 'Check your Roth IRA contributions'],
  ['The interest rate for your early payments (SEPP)', ['seppRateCeiling'], 'your early payments', 'Check the rate limit'],
  ['This saved plan uses an older rule for leftover pay', ['workingBudgetVersion'], 'leftover pay', 'Go to Spending', 'shared'],
  ['What you spend while working is not entered', ['workingExpenses'], 'leftover pay', 'Enter what you spend', 'shared'],
  ['An inheritance you selected has no amount', ['inheritanceAmount'], 'your projected inheritance', 'Review inheritance', 'shared'],
  ['Your income for one or both', ['historicalMagi'], 'Medicare surcharges', 'Enter past income', 'shared'],
  ['Marketplace premium assistance is on', ['acaEligible', 'acaAnnualPremium', 'acaBenchmarkPremium'], 'Marketplace premium assistance', 'Fill in the missing details', 'shared'],
  ['Yearly spending for the surviving spouse', ['survivorBaseExpenses'], 'spending after one spouse dies', 'Enter the spending', 'shared'],
];

// blockers: from planBlockers. Those items stop the plan, so they come first.
export function buildReviewItems(notices = [], inputs = {}, blockers = []) {
  const couple = inputs.mode === 'couple';
  // An older notice may have just the shared name. Offer both locations
  // then, but respect an explicit role on a person-specific notice.
  const people = couple ? ['primary', 'spouse'].map(owner => {
    const name = inputs.couple?.[owner]?.name || (owner === 'primary' ? 'Primary' : 'Spouse');
    const label = inputs.couple?.primary && inputs.couple?.spouse ? personName(inputs,owner) : name;
    return {owner, prefixes:[name+': ',label+': ']};
  }) : [{ owner: 'individual', prefixes:[''] }];
  const items = notices.map((message, index) => {
    const year = /^(\d{4}): /.exec(message);
    if (year) return { id: `review-${index}`, message, year: Number(year[1]), targets: [], impact: 'results for this year', action: 'Look at this year' };
    const matches = prefix => person => person.prefixes.some(name => message.startsWith(name + prefix));
    const rule = rules.find(([prefix]) => message.startsWith(prefix) || people.some(matches(prefix)));
    if (!rule) return { id: `review-${index}`, message, targets: [], impact: 'your plan’s results', action: 'Go to tax and account details' };
    const [prefix, fields, impact, action, scope] = rule;
    const owners = scope === 'shared' ? [couple ? 'shared' : 'individual']
      : people.filter(matches(prefix)).map(person => person.owner);
    return { id: `review-${index}`, message, impact, action, targets: owners.map(owner => ({ owner, fields })),
      blocking: blockers.some(b => owners.includes(b.owner) && fields.includes(b.fields[0])) };
  });
  return items.sort((a, b) => Boolean(b.blocking) - Boolean(a.blocking));
}

export function fieldReviews(items, owner, key) {
  return items.filter(item => item.targets.some(target => target.owner === owner && target.fields.includes(key)));
}

import { fieldLabel, personName } from '../finance/fieldLabels.js';

// These mappings route existing engine notices; they do not decide validity or
// reproduce eligibility rules. Unrecognized notices remain visible and actionable.
export const rules = [
  ['Money in a past employer’s plan', ['currentEmployerPlan'], 'early-withdrawal penalties', 'Review 401(k) employer'],
  ['The year you first put money in a Roth IRA', ['rothFirstContributionYear'], 'tax on Roth withdrawals', 'Enter first Roth IRA year'],
  ['The year you first put Roth money in your work plan', ['roth401kFirstYear'], 'tax on Roth withdrawals from your work plan', 'Enter first Roth work plan year'],
  ['What this employer paid you last year', ['priorEmployerWages', 'rothCatchupAvailable'], 'catch-up contributions after age 50', 'Enter last year’s pay'],
  ['Your HSA health plan', ['hsaCoverage'], 'your HSA contributions', 'Choose your HSA health plan'],
  ['Healthcare costs before Medicare are missing', ['healthcarePre65'], 'your expenses before Medicare', 'Enter costs before Medicare'],
  ['Healthcare costs with Medicare are missing', ['healthcarePost65'], 'your expenses with Medicare', 'Enter costs with Medicare'],
  ['The health costs your HSA can pay', ['hsaQualifiedExpenses', 'hsaQualifiedPremiums'], 'tax-free use of your HSA', 'Review HSA payments'],
  ['Early payments (SEPP) need', ['birthDate', 'seppStartDate', 'seppAccountAmount'], 'early-withdrawal penalties', 'Complete early payment details'],
  ['New early payments (SEPP) must start', ['seppStartDate', 'birthDate'], 'early-withdrawal penalties', 'Check early payment dates'],
  ['Your early payments (SEPP) have already started', ['seppAnnualPayment'], 'your early payments', 'Enter annual SEPP amount'],
  ['The tax or interest you owe for changing', ['seppRecaptureTax', 'seppRecaptureInterest'], 'taxes you owe', 'Enter tax and interest'],
  ['Choose what happens to this person’s retirement accounts', ['spouseInheritance'], 'assets left for the surviving spouse', 'Review account transfer to spouse'],
  ['The share of the pension', ['pensionSurvivorFraction'], 'income for the surviving spouse', 'Enter survivor’s pension share'],
  ['Early payments (SEPP) follow different rules', ['seppStartDate', 'deathYear'], 'withdrawals in the year of death', 'Review early payment dates'],
  ['The survivor benefit from Social Security', ['survivorSsAnnual'], 'income for the surviving spouse', 'Enter survivor benefit'],
  ['This person dies before they retire', ['deathYear'], 'the years before retirement', 'Check the year of death'],
  ['Working while you get Social Security', ['ssMonthlyEarnings'], 'your Social Security payments', 'Review pay by month'],
  ['Your salary is missing', ['salaryIncome'], 'your workplace contributions', 'Enter your salary'],
  ['Your yearly Roth IRA contributions are not counted', ['iraRothEligible', 'contribRothIra'], 'your Roth IRA contributions', 'Check Roth IRA eligibility'],
  ['The interest rate for your early payments (SEPP)', ['seppRateCeiling'], 'your early payments', 'Check the early payment rate limit'],
  ['This saved plan uses an older rule for leftover pay', ['workingBudgetVersion'], 'leftover pay', 'Review working budget update', 'shared'],
  ['What you spend while working is not entered', ['workingExpenses'], 'leftover pay', 'Enter what you spend while working', 'shared'],
  ['An inheritance you selected has no amount', ['inheritanceAmount'], 'your projected inheritance', 'Review inheritance', 'shared'],
  ['Your income for one or both', ['historicalMagi'], 'Medicare surcharges', 'Enter past income', 'shared'],
  ['Marketplace premium assistance is on', ['acaEligible', 'acaAnnualPremium', 'acaBenchmarkPremium'], 'Marketplace premium assistance', 'Complete Marketplace details', 'shared'],
  ['Yearly spending for the surviving spouse', ['survivorBaseExpenses'], 'spending after one spouse dies', 'Enter survivor spending', 'shared'],
  ['Your yearly card payment may be less', ['debtAnnualPayment'], 'your credit card balance', 'Review yearly card payment', 'shared'],
  ['You changed the age when required withdrawals start', ['rmdStartAge'], 'required withdrawals', 'Review withdrawal start age'],
  ['Check that you can take lifetime payments', ['inheritedEligibleBeneficiary'], 'inherited account payments', 'Review lifetime payment eligibility'],
  ['We added a spousal benefit', ['ssIncludesSpousal'], 'Social Security income', 'Review spousal benefit', 'both'],
];

// A preview names the subject. The action describes the control a link opens.
// Use the original rule, even when the first missing field changes as people type.
const topics = {
  currentEmployerPlan:'Workplace retirement plan',
  rothFirstContributionYear:'First Roth IRA contribution year',
  roth401kFirstYear:'First workplace Roth contribution year',
  priorEmployerWages:'Last year’s pay',
  hsaCoverage:'HSA coverage',
  healthcarePre65:'Costs before Medicare',
  healthcarePost65:'Costs with Medicare',
  hsaQualifiedExpenses:'HSA payments',
  birthDate:'Early retirement payments',
  seppStartDate:'Early payment dates',
  seppAnnualPayment:'Annual early payment',
  seppRecaptureTax:'Tax and interest on early payments',
  spouseInheritance:'Retirement accounts after a death',
  pensionSurvivorFraction:'Survivor’s pension share',
  survivorSsAnnual:'Social Security survivor benefit',
  deathYear:'Death before retirement',
  ssMonthlyEarnings:'Pay while receiving Social Security',
  salaryIncome:'Salary before retirement',
  iraRothEligible:'Roth IRA eligibility',
  seppRateCeiling:'Early payment interest rate',
  workingBudgetVersion:'Working budget update',
  workingExpenses:'Spending while working',
  inheritanceAmount:'Inheritance amount',
  historicalMagi:'Past income for Medicare',
  acaEligible:'Marketplace premium assistance',
  survivorBaseExpenses:'Surviving spouse’s spending',
  debtAnnualPayment:'Credit card payments',
  rmdStartAge:'Required withdrawal age',
  inheritedEligibleBeneficiary:'Inherited account payments',
  ssIncludesSpousal:'Social Security spousal benefit',
};

const missingActions = {
  birthDate: 'Enter date of birth', seppStartDate: 'Enter first payment date',
  seppAccountAmount: 'Enter early payment account amount',
  seppRecaptureTax: 'Enter penalty tax', seppRecaptureInterest: 'Enter interest owed',
  acaEligible: 'Check Marketplace eligibility', acaAnnualPremium: 'Enter yearly Marketplace premium',
  acaBenchmarkPremium: 'Enter benchmark premium',
};

// Narrow a multi-field notice to the entries still needed. This only selects
// destinations for an existing notice. It never creates one or changes the plan.
function missingFields(fields, values) {
  const pending = fields.filter(key => {
    if (key === 'seppRecaptureTax' || key === 'seppRecaptureInterest') return values[key] == null;
    return !values[key];
  });
  return pending.length ? pending : fields;
}

function guidance(key, fields) {
  switch (key) {
    case 'currentEmployerPlan':
      return 'Your plan counts a 10% early-withdrawal penalty on this 401(k), even if an exception may apply. For a previous employer, leave the employer box clear and select “'+fieldLabel('pastPlanPenaltyChecked')+'” to keep the penalty.';
    case 'rothFirstContributionYear':
      return 'Your first Roth IRA contribution year is missing. We use the first year of your plan to estimate taxes on withdrawals. Enter the actual year if you know it.';
    case 'roth401kFirstYear':
      return 'Without the year you first made a Roth contribution at work, the plan may tax some earnings when you withdraw them. Enter the first year for this workplace plan.';
    case 'priorEmployerWages':
      return 'Last year’s pay from this employer is missing. We use it to check whether catch-up contributions must go into a Roth account. Enter that pay and review the Roth option.';
    case 'hsaCoverage':
      return 'Your health plan is missing, so we leave out new HSA contributions. Choose your coverage or select “None” if you can’t contribute.';
    case 'hsaQualifiedExpenses':
      return 'Your plan assumes no tax-free HSA payments. Enter the yearly bills or eligible premiums your HSA can pay, or clear “'+fieldLabel('useHsaPayments')+'” if you won’t use it.';
    case 'acaEligible':
      return fields.length > 1 ? 'Your plan can’t estimate Marketplace assistance yet. Complete the missing coverage and premium details or turn off the estimate.'
        : ({
          acaEligible: 'Check whether other coverage rules out assistance. Confirm eligibility only if it applies, or turn off the estimate.',
          acaAnnualPremium: 'Enter your full yearly Marketplace premium before assistance, or turn off the estimate.',
          acaBenchmarkPremium: 'Enter the yearly premium for the second-cheapest Silver plan in your area, or turn off the estimate.',
        })[fields[0]];
    case 'birthDate':
      return 'Your plan needs the missing dates or account amount to calculate early payments (SEPP). Turn off these payments if you don’t plan to take them.';
    case 'seppAnnualPayment':
      return 'Your early payments (SEPP) started before this plan. Enter the annual amount already set for these payments so the plan can include them.';
    case 'seppRecaptureTax':
      return 'You entered a year when early payments changed. Enter the tax and interest owed, including $0 if you owe none. Clear the year if you entered it by mistake.';
    case 'spouseInheritance':
      return 'The projection leaves out these retirement accounts after the owner dies. Choose whether the surviving spouse takes them over so the plan can calculate the remaining balances.';
    case 'pensionSurvivorFraction':
      return 'The plan assumes the pension ends when its owner dies. Enter the percentage a surviving spouse would receive, or leave it blank if the pension stops.';
    case 'survivorSsAnnual':
      return 'The plan estimates the surviving spouse’s Social Security benefit. Enter the yearly amount from Social Security if available, or keep the estimate.';
    case 'deathYear':
      return 'The year of death you entered comes before retirement. Check the year. If it’s intentional, review the survivor’s spending and pension income.';
    case 'ssMonthlyEarnings':
      return 'Pay while you receive Social Security can affect your benefit. We spread your pay evenly over the year. If that’s right, select “'+fieldLabel('evenPayChecked')+'”. If your pay varies, add monthly amounts.';
    case 'salaryIncome':
      return 'Your salary is blank or $0, so the plan leaves out workplace contributions, employer matches and HSA contributions. Enter your yearly salary if you expect pay.';
    case 'iraRothEligible':
      return 'The plan leaves out your Roth IRA contributions until you confirm that your income allows them. Review the yearly amount and select the box only if you qualify.';
    case 'workingBudgetVersion':
      return 'This plan uses an older rule for leftover pay. Review the change, then choose “Update my working budget”.';
    case 'workingExpenses':
      return 'The plan assumes you spend your remaining pay while working. To use your own estimate, choose an expense category and enter the yearly amount.';
    case 'inheritanceAmount':
      return 'A selected inheritance has no amount, so the plan leaves it out. Enter an amount above $0 or clear “Include in calculations”.';
    case 'survivorBaseExpenses':
      return 'The plan assumes the surviving spouse spends as much as both of you do together. If that would change, enter a yearly estimate.';
    case 'debtAnnualPayment':
      return 'Your card balance may grow because the yearly payment may not cover interest. Check your payment and interest rate.';
    case 'rmdStartAge':
      return 'Your plan uses the age you chose for required withdrawals. To keep it, select “'+fieldLabel('rmdAgeChecked')+'”. Otherwise, choose “Use the age set by law”.';
    case 'inheritedEligibleBeneficiary':
      return 'You selected lifetime payments from this inherited account. Confirm eligibility only if you qualify, or review the payment schedule with the plan administrator.';
    case 'ssIncludesSpousal':
      return 'The plan adds a spousal benefit. Check with Social Security. If your estimate already includes it or you don’t qualify, select the option to leave it out.';
  }
}

const information = [
  ['More than one amount of help with health insurance', 'multipleCredits', 'Marketplace assistance', 'Marketplace assistance estimates',
    'Several estimates of Marketplace assistance were possible. The plan used the largest amount. No change is needed.'],
  ['In some years your income may be low enough', 'lowMarketplaceIncome', 'health coverage', 'Other health coverage',
    'You may qualify for Medicaid or a state health program in some years. The plan excludes those programs. Check eligibility with your state before relying on the estimate.'],
  ['In some years we withdraw slightly more', 'taxStep', 'withdrawals for taxes', 'Extra withdrawals for taxes',
    'A tax limit can make the plan withdraw slightly more than you need. The extra stays in your plan. No change is needed.'],
];

function calculationTopic(message,year) {
  if (message.includes('Medicare surcharge')) return 'Medicare surcharge in '+year;
  if (message.includes('Marketplace premium assistance')) return 'Marketplace assistance in '+year;
  if (message.includes('exact tax')) return 'Tax estimate for '+year;
  return 'Projection for '+year;
}

// blockers: from planBlockers. Those items stop the plan, so they come first.
export function buildReviewItems(notices = [], inputs = {}, blockers = [], rows = []) {
  const couple = inputs.mode === 'couple';
  // An older notice may have just the shared name. Offer both locations
  // then, but respect an explicit role on a person-specific notice.
  const people = couple ? ['primary', 'spouse'].map(owner => {
    const name = inputs.couple?.[owner]?.name || (owner === 'primary' ? 'Primary' : 'Spouse');
    const label = inputs.couple?.primary && inputs.couple?.spouse ? personName(inputs,owner) : name;
    return {owner, name, label, prefixes:[name+': ',label+': ']};
  }) : [{ owner: 'individual', prefixes:[''] }];
  const items = notices.map((message, index) => {
    const year = /^(\d{4}): /.exec(message);
    if (year) return { id: `review-${index}`, message, year: Number(year[1]), targets: [], impact: 'results for this year',
      topic:calculationTopic(message,year[1]), informational:true, blocking:false, action: 'Review '+year[1] };
    const matches = prefix => person => person.prefixes.some(name => message.startsWith(name + prefix));
    const rule = rules.find(([prefix]) => message.startsWith(prefix) || people.some(matches(prefix)));
    if (!rule) {
      const info = information.find(([start])=>message.startsWith(start));
      const affected = info && rows.find(row=>row[info[1]]);
      const impact = info?.[2] || 'your plan’s results';
      return {id:`review-${index}`, message, targets:[], impact, year:affected?.year,
        topic:info?.[3] || 'Plan estimate', hint:info?.[4], informational:true, blocking:false,
        action:affected ? 'Review '+impact+' in '+affected.year : 'Review '+impact};
    }
    const [prefix, fields, impact, action, scope] = rule;
    const owners = scope === 'shared' ? [couple ? 'shared' : 'individual']
      : people.filter(person => scope === 'both' || matches(prefix)(person)).map(person => person.owner);
    const narrow = ['birthDate','seppRecaptureTax','acaEligible'].includes(fields[0]);
    const targets = owners.map(owner => {
      const values = couple ? inputs.couple?.[owner] : inputs;
      const target = {owner, fields:narrow ? missingFields(fields, values ?? {}) : fields};
      if (couple) target.name = owner === 'shared' ? 'Household' : people.find(p=>p.owner===owner).label;
      // Start at the choice, so someone who won't use an HSA sees how to turn it off.
      if (fields[0]==='hsaQualifiedExpenses') target.links = [{field:'useHsaPayments',action}];
      if (narrow) {
        target.links = target.fields.map(field=>({field, action:missingActions[field]}));
        // These links focus existing controls. They never change a choice.
        if (fields[0]==='acaEligible') target.links.push({field:'useAcaSubsidyEstimate',action:'Review assistance setting'});
        if (fields[0]==='birthDate') target.links.push({field:'useSepp',action:'Review early payment setting'});
        if (fields[0]==='seppRecaptureTax') target.links.push({field:'seppModificationYear',action:'Review year payments changed'});
      }
      return target;
    });
    const first = targets[0];
    const hint = first && guidance(fields[0],first.fields);
    const subject = people.find(matches(prefix));
    // Preserve the original subject when both partners have the same name.
    // A combined advisory offers both links and must not assign one person's role.
    const name = owners.length>1 && scope!=='both' ? subject?.name : subject?.label;
    const afterDeath = fields[0]==='seppStartDate' && fields.includes('deathYear');
    return { id: `review-${index}`, message, impact, targets,
      topic:afterDeath ? 'Early payments after a death' : topics[fields[0]],
      informational:afterDeath,
      title: fields[0]==='hsaQualifiedExpenses' ? 'No tax-free HSA payments' : undefined,
      action: narrow && first?.fields.length === 1 ? first.links[0].action : action,
      hint: hint && (name ? name+': '+hint : hint),
      blocking: !afterDeath && blockers.some(b => owners.includes(b.owner) && fields.includes(b.fields[0])) };
  });
  return items.sort((a, b) => Boolean(b.blocking) - Boolean(a.blocking));
}

// A plan from an earlier year still projects correctly from its first year. The
// reminder keeps someone from changing the age alone, which shifts retirement.
export function startYearReview(inputs, now) {
  const couple = inputs.mode === 'couple';
  const start = (couple ? inputs.couple.shared : inputs).projectionStartYear;
  if (!(start < now)) return [];
  const age = owner => ({owner,fields:['currentAge'],links:[{field:'currentAge',action:'Edit age now'}],
    name:couple ? personName(inputs,owner) : undefined});
  return [{id:'review-start-year',topic:'Update for '+now,impact:'the years in your plan',action:'Edit first year',
    informational:false,blocking:false,
    message:`This plan starts in ${start}. To update it for ${now}, change the first year, ${couple ? 'both ages' : 'your age'
      } and your January 1 balances together. If you change only the age, retirement moves to a different year.`,
    targets:[{owner:couple ? 'shared' : 'individual',fields:['projectionStartYear'],links:[{field:'projectionStartYear',action:'Edit first year'}],
      name:couple ? 'Household' : undefined}, ...(couple ? ['primary','spouse'] : ['individual']).map(age)]}];
}

export function fieldReviews(items, owner, key) {
  return items.filter(item => item.targets.some(target => target.owner === owner && target.fields.includes(key)));
}

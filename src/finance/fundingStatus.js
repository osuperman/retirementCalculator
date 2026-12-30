import {unsupportedNewSepp} from './policy.js';
// Settings that stop the plan from being calculated, each with the field that fixes it.
export function planBlockers(inputs, rows) {
  const couple = inputs.mode === 'couple';
  const shared = couple ? inputs.couple.shared : inputs;
  const household = couple ? 'shared' : 'individual';
  const people = (couple ? ['primary','spouse'] : ['individual']).map(owner => ({owner, p: couple ? inputs.couple[owner] : inputs}));
  const blockers = [];
  const add = (owner, field, message) => {
    const name = owner === 'primary' ? inputs.couple.primary.name || 'Primary' : owner === 'spouse' ? inputs.couple.spouse.name || 'Spouse' : '';
    // The SEPP checkbox is the fallback because its fields are hidden while it is off.
    blockers.push({owner, fields: field.startsWith('sepp') ? [field,'useSepp'] : [field], message: name ? `${name}: ${message}` : message});
  };
  if (shared.workingBudgetVersion===1 && people.some(({p})=>
    p.currentAge<p.retirementAge || (p.currentAge===p.retirementAge && p.retirementMonth>1)))
    add(household,'workingBudgetVersion','This saved plan uses an old rule for your pay. Open Spending and press “Update my working budget”.');
  const needsMarketplace = rows.some(row=>row.schedule?.medical)
    ? rows.some(row=>row.schedule?.medical?.some(part=>part.pre>0))
    : people.some(({p}) => p.retirementAge<65 && p.currentAge<65 && p.healthcarePre65>0);
  if (shared.useAcaSubsidyEstimate && needsMarketplace) {
    if (!shared.acaEligible) add(household,'acaEligible','Check whether other coverage rules out assistance. Confirm if eligible, or turn off “Estimate Marketplace premium assistance”.');
    if (!(shared.acaAnnualPremium>0)) add(household,'acaAnnualPremium','Enter your yearly Marketplace premium before assistance, or turn off “Estimate Marketplace premium assistance”.');
    if (!(shared.acaBenchmarkPremium>0)) add(household,'acaBenchmarkPremium','Enter the yearly premium for the second-cheapest Silver plan in your area, or turn off “Estimate Marketplace premium assistance”.');
  }
  // Use the balances actually excluded after the first death. A later death
  // after the horizon cannot change funding, and new savings can create a
  // transfer even if opening balances were zero.
  const excluded = couple && rows.find(r=>r.excludedEstate > 0);
  if (excluded) for (const {owner,p} of people) if (p.deathYear != null && p.deathYear<=excluded.year && p.spouseInheritance!=='own')
    add(owner,'spouseInheritance','A year of death is entered, but not what happens to this person’s retirement accounts. Choose what happens to them.');
  for (const {owner,p} of people) {
    if (p.useSepp) {
      const startYear = Number(p.seppStartDate?.slice(0,4));
      if (!p.birthDate) add(owner,'birthDate','Early retirement account payments (SEPP) are on, but the date of birth is missing.');
      if (!p.seppStartDate) add(owner,'seppStartDate','Early retirement account payments (SEPP) are on, but the first payment date is missing.');
      if (!(p.seppAccountAmount>0)) add(owner,'seppAccountAmount','Early retirement account payments (SEPP) are on, but the account amount is missing.');
      if (p.birthDate && p.seppStartDate && p.seppAnnualPayment == null) {
        const age = startYear-Number(p.birthDate.slice(0,4));
        if (startYear<shared.projectionStartYear) add(owner,'seppAnnualPayment','Early retirement account payments (SEPP) have already started, but the established yearly payment is missing.');
        else if (!(age>=18 && age<60)) add(owner,'seppStartDate','New early retirement account payments (SEPP) must start between ages 18 and 59. Check the first payment date and date of birth.');
        else if (unsupportedNewSepp(p)) add(owner,'seppRateCeiling','The interest rate for early retirement account payments (SEPP) is above the confirmed limit. Enter the verified federal rate, or lower the SEPP rate.');
      }
    }
    if (p.seppModificationYear != null) {
      if (p.seppRecaptureTax == null) add(owner,'seppRecaptureTax','A SEPP change year is entered, but the tax owed for that change is missing.');
      if (p.seppRecaptureInterest == null) add(owner,'seppRecaptureInterest','A SEPP change year is entered, but the interest owed for that change is missing.');
    }
  }
  return blockers;
}

// Keep input completeness, numerical validity, eligibility and cash flow distinct.
export function fundingStatus(inputs, rows, notices) {
  const unresolved = !rows.length || rows.some(r=>r.calculationValid===false || !Number.isFinite(r.total));
  const blockers = planBlockers(inputs, rows);
  const blocked = blockers.length > 0;
  const modelNotices = [...notices];
  if (rows.some(r=>r.multipleCredits)) modelNotices.push('More than one amount of help with health insurance was possible. We used the largest one.');
  if (rows.some(r=>r.lowMarketplaceIncome)) modelNotices.push('In some years your income may be low enough for Medicaid or a state health program. We don’t count those programs, so check if you qualify.');
  if (rows.some(r=>r.taxStep)) modelNotices.push('In some years we withdraw slightly more than you need because of how a tax limit works. The extra stays in your plan.');
  return {modelNotices, calculationValid: !unresolved && !blocked, blocked, blockers,
    calculationStatus: blocked ? 'missing' : unresolved ? 'unresolved' : modelNotices.length ? 'estimate' : 'complete'};
}

// A deposit during the year can fund withdrawals even with no opening
// portfolio. The withdrawals still count, but there is no rate to report.
export function withdrawalRateForYear(row, opening) {
  return Number.isFinite(row?.grossWithdrawal) && Number.isFinite(opening) && opening>0
    ? row.grossWithdrawal/opening : null;
}

export function firstFullYear(rows, opening, people) {
  const index = rows.findIndex(r=>r.phase !== 'accumulation' && people.every(p=>
    (p.deathYear && p.deathYear<r.year) || p.currentAge + r.year - rows[0].year > p.retirementAge ||
    (p.currentAge + r.year - rows[0].year === p.retirementAge && (p.retirementMonth ?? 1) === 1)));
  const balance = index > 0 ? rows[index-1].total : opening;
  return {fullRetirementYear: rows[index]?.year ?? null, fullWithdrawalRate: withdrawalRateForYear(rows[index],balance)};
}

export function scaledBudget(shared, value) {
  const changes = {baseExpenses:value};
  if (shared.survivorBaseExpenses != null && shared.baseExpenses>0)
    changes.survivorBaseExpenses = shared.survivorBaseExpenses*value/shared.baseExpenses;
  if (shared.survivorBaseExpensesItems && shared.baseExpenses>0)
    changes.survivorBaseExpensesItems=Object.fromEntries(Object.entries(shared.survivorBaseExpensesItems)
      .map(([name,cost])=>[name,cost*value/shared.baseExpenses]));
  return changes;
}

// Both amounts are in today's dollars. Allow for compounded floating-point
// error over a long horizon, always less than half a cent.
export function meetsPortfolioGoal(ending, goal) {
  if (!Number.isFinite(ending) || !Number.isFinite(goal)) return false;
  const tolerance = Math.min(.004, 256 * Number.EPSILON * Math.abs(goal));
  return ending >= goal || goal - ending <= tolerance;
}

export function fundingBounds(success, unresolved, total) {
  const p = success / total;
  // Wilson 95% interval measures sampling noise only for a fully classified sample.
  const z = 1.95996398454;
  const scale = 1 + z*z/total;
  const center = (p + z*z/(2*total))/scale;
  const half = z*Math.sqrt(p*(1-p)/total + z*z/(4*total*total))/scale;
  return {lower:p, upper:(success+unresolved)/total,
    sampling: unresolved ? null : [Math.max(0,center-half),Math.min(1,center+half)]};
}

export function emptyProjection(message) {
  return {yearlyData:[],summary:{modelNotices:[message], calculationValid:false, blocked:true, blockers:[],
    calculationStatus:'missing', currentTotal:0, portfolioAtRetirement:null,portfolioAtEnd:null,
    totalUnmetCashFlow:0, year1WithdrawalRate:null,year1Spending:0,totalTaxesPaid:0,totalConverted:0,depleted:false}};
}

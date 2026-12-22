import {unsupportedNewSepp} from './policy.js';
// Keep input completeness, numerical validity, eligibility and cash flow distinct.
export function fundingStatus(inputs, rows, notices) {
  const couple = inputs.mode === 'couple';
  const shared = couple ? inputs.couple.shared : inputs;
  const people = couple ? [inputs.couple.primary, inputs.couple.spouse] : [inputs];
  // Use the balances actually excluded after the first death. A later death
  // after the horizon cannot change funding, and new savings can create a
  // transfer even if opening balances were zero.
  const uncertainOwnership = couple && rows.some(r=>r.excludedEstate > 0);
  const invalidSchedule = people.some(p =>
    unsupportedNewSepp(p) ||
    (p.useSepp && (!p.birthDate || !p.seppStartDate || !(p.seppAccountAmount>0) ||
      (Number(p.seppStartDate.slice(0,4)) < shared.projectionStartYear && p.seppAnnualPayment == null))) ||
    (p.seppModificationYear != null && (p.seppRecaptureTax == null || p.seppRecaptureInterest == null)));
  const missingCoverage = shared.useAcaSubsidyEstimate && people.some(p => p.retirementAge<65 && p.currentAge<65 && p.healthcarePre65>0) &&
    (!shared.acaEligible || !(shared.acaAnnualPremium>0 && shared.acaBenchmarkPremium>0));
  const unresolved = !rows.length || rows.some(r=>r.calculationValid===false || !Number.isFinite(r.total));
  const previousPayroll = shared.workingBudgetVersion===1 && people.some(p=>
    p.currentAge<p.retirementAge || (p.currentAge===p.retirementAge && p.retirementMonth>1));
  const blocked = previousPayroll || uncertainOwnership || invalidSchedule || missingCoverage;
  const modelNotices = [...notices];
  if (rows.some(r=>r.multipleCredits)) modelNotices.push('Multiple premium and withdrawal combinations are feasible. This projection uses the largest verified credit.');
  if (rows.some(r=>r.lowMarketplaceIncome)) modelNotices.push('Check Medicaid or state coverage eligibility at this income. Marketplace estimates do not include those programs.');
  if (rows.some(r=>r.taxStep)) modelNotices.push('A tax threshold required rounding the withdrawal up. The unused amount remains in the plan.');
  return {modelNotices, calculationValid: !unresolved && !blocked, blocked,
    calculationStatus: blocked ? 'missing' : unresolved ? 'unresolved' : modelNotices.length ? 'estimate' : 'complete'};
}

export function firstFullYear(rows, opening, people) {
  const index = rows.findIndex(r=>r.phase !== 'accumulation' && people.every(p=>
    (p.deathYear && p.deathYear<r.year) || p.currentAge + r.year - rows[0].year > p.retirementAge ||
    (p.currentAge + r.year - rows[0].year === p.retirementAge && (p.retirementMonth ?? 1) === 1)));
  const balance = index > 0 ? rows[index-1].total : opening;
  return {fullRetirementYear: rows[index]?.year ?? null, fullWithdrawalRate: index<0 || !(balance>0)
    ? null : rows[index].grossWithdrawal/balance};
}

export function scaledBudget(shared, value) {
  const changes = {baseExpenses:value};
  if (shared.survivorBaseExpenses != null && shared.baseExpenses>0)
    changes.survivorBaseExpenses = shared.survivorBaseExpenses*value/shared.baseExpenses;
  return changes;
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
  return {yearlyData:[],summary:{modelNotices:[message], calculationValid:false, blocked:true,
    calculationStatus:'missing', currentTotal:0, portfolioAtRetirement:null,portfolioAtEnd:null,
    totalUnmetCashFlow:0, year1WithdrawalRate:0,year1Spending:0,totalTaxesPaid:0,totalConverted:0,depleted:false}};
}

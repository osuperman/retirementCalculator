import { aliveFraction, benefitClaimAge, firstClaimMonth, socialSecurityPaid } from './policy.js';

// All dates below are inclusive calendar months except the death month, when
// SSA no longer pays the deceased worker. Keep pension and SS intervals distinct.
export function partTimePay(person, age, year, inflation) {
  const offset = 12 * (age - person.retirementAge) - ((person.retirementMonth || 1) - 1);
  const first = Math.max(0, -offset);
  const last = Math.min(12 * aliveFraction(person, year), 12 * person.partTimeYears - offset);
  return Math.round(person.partTimeIncome * inflation * Math.max(0, last - first) / 12);
}

export function pensionPay(person, age, year, start, inflation, other = null) {
  if (age < person.pensionStartAge || !person.pensionIncome) return 0;
  const pensionYear = Math.max(start, year + person.pensionStartAge - age);
  const first = age === person.pensionStartAge && age === person.retirementAge
    ? (person.retirementMonth || 1) - 1 : 0;
  const ownerEnd = aliveFraction(person, year) * 12;
  const survivorEnd = other ? aliveFraction(other, year) * 12 : 0;
  const months = Math.max(0, ownerEnd - first) +
    Math.max(0, survivorEnd - Math.max(ownerEnd, first)) * (person.pensionSurvivorFraction || 0);
  return Math.round(person.pensionIncome * (1 + inflation) ** (pensionYear - start)
    * (1 + person.pensionCola) ** (year - pensionYear) * months / 12);
}

const calendar = (year, month) => year * 12 + month - 1;
const claim = (p, birth) => calendar(birth + Math.max(62, Math.min(70, p.ssAge)), firstClaimMonth(p));
const died = p => p.deathYear == null ? Infinity : calendar(p.deathYear, p.deathMonth ?? 12);
const count = (start, end, year) => Math.max(0, Math.min(end, (year + 1) * 12) - Math.max(start, year * 12));
const atAge = (p, birth, age) => calendar(birth, p.ssBirthMonth || 1) + Math.round(12 * age);

// Ordinary retirement, auxiliary and nondisabled widow(er) cases. Disabled,
// child-in-care, ex-spouse and family maximum calculations need SSA estimates.
export function marriedBenefits(person, partner, year, start, fra, partnerFra, wages,
  factor, inflation, history, adjust) {
  const birth = start - person.currentAge;
  const workerBirth = start - partner.currentAge;
  const ownClaim = claim(person, birth), workerClaim = claim(partner, workerBirth);
  const end = died(person), workerEnd = died(partner);
  const effectiveStart = Math.max(ownClaim, workerClaim);
  const ownPia = person.ssIncome || 0, partnerPia = partner.ssIncome || 0;
  const ownRate = adjust(ownPia, benefitClaimAge(person), fra);
  const annual = Math.round(ownRate * factor);
  const own = socialSecurityPaid(person, year - birth, year, fra,
    year * 12 + 12 > ownClaim ? annual : 0, wages, inflation, history);
  const ownPaid = own.paid;
  const ownAnnual = own.entitlement / Math.max(1, count(ownClaim, end, year)) * 12;
  const early = Math.max(0, atAge(person, birth, fra) - effectiveStart);
  const reduction = 1 - Math.min(36, early) * 25 / 3600 - Math.max(0, early - 36) * 5 / 1200;
  const spousal = person.ssIncludesSpousal ? 0 : Math.max(0, partnerPia / 2 - ownPia)
    * reduction * factor * count(effectiveStart, Math.min(end, workerEnd), year) / 12;
  let survivor = 0;
  const first = Math.max(workerEnd, atAge(person, birth, 60),
    calendar(birth + (person.survivorSsAge ?? 60), person.survivorSsMonth ?? 1));
  if (count(first, end, year)) {
    // Survivor FRA cohorts lag retirement FRA by two years.
    const survivorFra = Math.min(67, 66 + Math.max(0, birth - 1956) / 6);
    const monthsEarly = Math.max(0, atAge(person, birth, survivorFra) - first);
    const widowFactor = 1 - .285 * monthsEarly / ((survivorFra - 60) * 12);
    const claimed = workerClaim < workerEnd;
    const workerAge = (Math.min(workerClaim, workerEnd) - calendar(workerBirth, partner.ssBirthMonth || 1)) / 12;
    const workerRate = adjust(partnerPia, Math.max(partnerFra, workerAge), partnerFra);
    const limit = claimed && workerAge < partnerFra
      ? Math.max(.825 * partnerPia, adjust(partnerPia, workerAge, partnerFra)) : Infinity;
    const widow = (person.survivorSsAnnual ?? Math.min(limit, workerRate * widowFactor)) * factor;
    const firstOnly = count(first, Math.min(end, ownClaim), year);
    const overlap = count(Math.max(ownClaim, first), end, year);
    survivor = (widow * firstOnly + Math.max(0, widow - ownAnnual) * overlap) / 12;
  }
  // Cap the combined benefit by the unused annual earnings-test deduction.
  const supplemental = spousal + survivor;
  const withheld = Math.min(supplemental, Math.max(0, (own.testAmount || 0) - own.withheld));
  const firstMonth = month => Math.max(1,Math.min(13, month - year*12 + 1));
  return {own:ownPaid, spousal, survivor, withheld, total:ownPaid + supplemental - withheld,
    ownStart:firstMonth(ownClaim), ownEnd:firstMonth(end)-1,
    spousalStart:firstMonth(effectiveStart), spousalEnd:firstMonth(Math.min(end,workerEnd))-1,
    survivorStart:firstMonth(first)};
}

export function irmaaStatus(plan, year, firstDeath = Infinity, current = 'mfj') {
  const approved = plan.irmaaApprovedMagi?.[year] != null;
  const status = approved ? plan.irmaaApprovedSingleYears?.[year] : plan.irmaaSingleYears?.[year-2];
  if (status != null) return status ? 'single' : 'mfj';
  return (approved ? year : year - 2) > firstDeath ? 'single' : current;
}

export function eligibleExpenses(person, medical) {
  if (medical.last === 12 && medical.start === 1) return person;
  const fraction = Math.max(0, medical.last - medical.start + 1) / 12;
  return {...person, hsaQualifiedExpenses: fraction * (person.hsaQualifiedExpenses || 0),
    hsaQualifiedPremiums: fraction * (person.hsaQualifiedPremiums || 0)};
}

// When the working budget is unknown, earmark only salary assigned to bills.
// Scheduled debt, care and purchases are explicit obligations in either mode.
export function workingLedger(plan, afterPayroll, incomeTax, savings, obligations, living,
  factor, workingFraction, fractionBeforeFirstRetirement, accumulation = false) {
  const takeHome = afterPayroll - incomeTax - savings;
  const full = plan.workingExpenses != null;
  const workingCosts = Math.round((plan.workingExpenses || 0) * factor * fractionBeforeFirstRetirement);
  const assignment = plan.workingContribution == null ? living :
    Math.min(living, Math.round(plan.workingContribution * factor * workingFraction));
  // Save the selection with the plan. Older plans can preview the new
  // payroll rule while retaining their original staggered surplus treatment.
  const unassigned = plan.workingBudgetVersion === 1 ? (accumulation ? Math.max(0,takeHome) : 0)
    : full ? 0 : Math.max(0, takeHome - obligations - assignment);
  return {
    wagesAvailable: afterPayroll - savings - unassigned,
    netSalary: takeHome,
    unassignedPay: unassigned,
    payrollSavings: savings,
    workingCosts,
    salaryIncomeTax: incomeTax,
    wageContribution: Math.max(0, takeHome - unassigned),
  };
}

// An overdue installment remains principal. Repeated attempts to collect it
// are not new cash shortfalls. New interest still increases the obligation.
export function debtTracking() {
  let unpaidReported = 0;
  return (due, gap, balanceAfterPayment) => {
    const missed = Math.min(due, gap);
    // Missed installments may be distinct portions of a larger balance.
    // Apply actual payments to previously reported amounts first.
    unpaidReported = Math.max(0, unpaidReported - (due - missed));
    const newlyMissed = Math.min(missed, Math.max(0,balanceAfterPayment - unpaidReported));
    unpaidReported += newlyMissed;
    return { unpaidInstallment: missed, newGap: Math.max(0, gap - missed + newlyMissed) };
  };
}

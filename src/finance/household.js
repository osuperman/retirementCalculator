import { aliveFraction, benefitClaimAge, firstClaimMonth, socialSecurityCredit, socialSecurityTest } from './policy.js';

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

// Ordinary two-person retirement, auxiliary and nondisabled survivor cases.
// Benefit amounts here are monthly. Separate records preserve each person's
// own retirement claim when deductions apply to the other worker's record.
function benefitRecord({person, fra, wages, history}, partner, year, start, factor, inflation, adjust) {
  const birth = start - person.currentAge;
  const workerBirth = start - partner.person.currentAge;
  const ownClaim = claim(person, birth), workerClaim = claim(partner.person, workerBirth);
  const end = died(person), workerEnd = died(partner.person);
  const effectiveStart = Math.max(ownClaim, workerClaim);
  const ownPia = person.ssIncome || 0, partnerPia = partner.person.ssIncome || 0;
  const ownRate = adjust(ownPia, benefitClaimAge(person), fra);
  const test = socialSecurityTest(person, year - birth, year, fra, wages, inflation);
  const first = Math.max(workerEnd, atAge(person, birth, 60),
    calendar(birth + (person.survivorSsAge ?? 60), person.survivorSsMonth ?? 1));
  const survivorFra = Math.min(67, 66 + Math.max(0, birth - 1956) / 6);
  const survivorFull = atAge(person, birth, survivorFra);
  let widowBase = 0, widowLimit = Infinity;
  if (count(first, end, year)) {
    const workerAge = (Math.min(workerClaim, workerEnd) - calendar(workerBirth, partner.person.ssBirthMonth || 1)) / 12;
    widowBase = adjust(partnerPia, Math.max(partner.fra, workerAge), partner.fra);
    if (workerClaim < workerEnd && workerAge < partner.fra) {
      const initial = adjust(partnerPia,workerAge,partner.fra);
      const credit = socialSecurityCredit(Math.round((partner.fra-workerAge)*12),partner.history.withheldMonths);
      widowLimit = Math.max(.825 * partnerPia, initial * credit);
    }
  }
  const firstMonth = month => Math.max(1,Math.min(13, month - year*12 + 1));
  const benefit = {own:0, spousal:0, survivor:0, withheld:0, total:0,
    ownStart:firstMonth(ownClaim), ownEnd:firstMonth(end)-1,
    spousalStart:firstMonth(effectiveStart), spousalEnd:firstMonth(Math.min(end,workerEnd))-1,
    survivorStart:firstMonth(first)};
  const full = atAge(person,birth,fra);
  const graceYear = Math.floor(Math.min(ownPia ? ownClaim : effectiveStart,first) / 12);
  const hasClaim = Math.min(benefit.ownStart,benefit.survivorStart) <= benefit.ownEnd;
  return {history, benefit, test, remaining:hasClaim ? test.testAmount : 0,
    grace:year===graceYear && Array.isArray(test.supplied),
    ownRate:Math.round(ownRate * factor)/12,
    ownEarly:Math.max(0,Math.round((fra-benefitClaimAge(person))*12)),
    supplement:person.ssIncludesSpousal ? 0 : Math.max(0,partnerPia/2-ownPia)*factor/12,
    spouseEarly:Math.max(0,full-effectiveStart),
    survivorFull, survivorEarly:Math.max(0,survivorFull-first), survivorMonths:(survivorFra-60)*12,
    widowBase, widowLimit, survivorEstimate:person.survivorSsAnnual, factor};
}

function monthlyEntitlement(record, month, year) {
  const {benefit:b, history, test} = record;
  const full = month > test.beforeFraMonths;
  const early = Math.max(0,record.spouseEarly-(full ? history.spouseMonths || 0 : 0));
  const reduction = 1 - Math.min(36,early)*25/3600 - Math.max(0,early-36)*5/1200;
  const own = month >= b.ownStart && month <= b.ownEnd
    ? record.ownRate * (full ? socialSecurityCredit(record.ownEarly,history.withheldMonths) : 1) : 0;
  const spousal = month >= b.spousalStart && month <= b.spousalEnd ? record.supplement*reduction : 0;
  let survivor = 0;
  if (month >= b.survivorStart && month <= b.ownEnd) {
    const credited = calendar(year,month) >= record.survivorFull ? history.survivorMonths || 0 : 0;
    const widowFactor = 1 - .285 * Math.max(0,record.survivorEarly-credited) / record.survivorMonths;
    const widow = record.survivorEstimate ?? Math.min(record.widowLimit,record.widowBase*widowFactor);
    survivor = Math.max(0,widow*record.factor/12-own);
  }
  const exempt = full || (record.grace && test.earnings[month-1] <= test.limit/12);
  return {own,spousal,survivor,original:spousal+survivor,exempt,ownCharged:false,auxCharged:false};
}

// SSA POMS RS 02501.095, .110 and .150. Charge the supporting worker
// first. A partial family check has two original shares for the worker
// and one for the spouse, capped by each person's actual entitlement.
function chargeEarnings(record, pay, partner) {
  if (pay.exempt || record.remaining <= 0) return;
  const family = pay.own + partner.spousal;
  const personal = pay.spousal + pay.survivor;
  const charge = Math.min(record.remaining,family + personal);
  if (charge <= 0) return;
  record.remaining -= charge;
  pay.ownCharged = pay.own > 0;
  if (partner.spousal > 0) {
    partner.auxCharged = true;
    const left = family-charge;
    const spouseShare = Math.min(partner.spousal,Math.max(left/3,left-pay.own));
    pay.own = left-spouseShare;
    partner.spousal = spouseShare;
  } else {
    // Dual entitlement. The other worker's deduction may have already
    // reduced this person's supplemental amount, but never their own check.
    const extra = Math.min(personal,charge*pay.original/(pay.own+pay.original));
    pay.auxCharged ||= extra > 0;
    pay.own = Math.max(0,pay.own-(charge-extra));
    if (pay.spousal > 0) pay.spousal -= extra;
    else pay.survivor -= extra;
  }
}

function postBenefit({benefit:b,history}, pay, month) {
  if (pay.ownCharged) history.withheldMonths++;
  if (pay.auxCharged) {
    const key = month >= b.survivorStart ? 'survivorMonths' : 'spouseMonths';
    history[key] = (history[key] || 0)+1;
  }
  b.own += pay.own;
  if (month >= b.survivorStart) b.survivor += pay.original;
  else b.spousal += pay.original;
  b.withheld += pay.original - (pay.spousal+pay.survivor);
  const total = pay.own+pay.spousal+pay.survivor;
  b.total += total;
  if (b.monthly) b.monthly.push(total);
}

export function marriedBenefits(primary, spouse, year, start, factor, inflation, adjust) {
  const a = benefitRecord(primary,spouse,year,start,factor,inflation,adjust);
  const b = benefitRecord(spouse,primary,year,start,factor,inflation,adjust);
  // Preserve month boundaries for a deduction, a change in rates, or a
  // switch to survivor income. Most years use a constant monthly rate.
  const special = a.remaining || b.remaining || a.benefit.survivorStart <= 12 ||
    b.benefit.survivorStart <= 12 || a.test.beforeFraMonths%12 || b.test.beforeFraMonths%12;
  if (!special) {
    return [a,b].map(record=>{
      const row = record.benefit;
      const own = monthlyEntitlement(record,row.ownStart,year).own;
      const spousal = monthlyEntitlement(record,row.spousalStart,year).spousal;
      row.own = own * Math.max(0,row.ownEnd-row.ownStart+1);
      row.spousal = spousal * Math.max(0,row.spousalEnd-row.spousalStart+1);
      row.total = row.own + row.spousal;
      return row;
    });
  }
  a.benefit.monthly=[];
  b.benefit.monthly=[];
  for (let month=1;month<=12;month++) {
    const p = monthlyEntitlement(a,month,year);
    const s = monthlyEntitlement(b,month,year);
    if (p.spousal > 0) {
      chargeEarnings(b,s,p);
      chargeEarnings(a,p,s);
    } else {
      chargeEarnings(a,p,s);
      chargeEarnings(b,s,p);
    }
    postBenefit(a,p,month);
    postBenefit(b,s,month);
  }
  return [a.benefit,b.benefit];
}

export function irmaaStatus(plan, year, firstDeath = Infinity, current = 'mfj') {
  const approved = plan.irmaaApprovedMagi?.[year] != null;
  const status = approved ? plan.irmaaApprovedSingleYears?.[year] : plan.irmaaSingleYears?.[year-2];
  if (status != null) return status ? 'single' : 'mfj';
  return (approved ? year : year - 2) > firstDeath ? 'single' : current;
}

export function eligibleExpenses(person, medical) {
  if (person.useHsaPayments === false) return {...person, hsaQualifiedExpenses:0, hsaQualifiedPremiums:0};
  const premiumStart = person.hsaPremiumType === 'medicare'
    ? (medical.afterStart ?? medical.start) : medical.start;
  if (medical.last === 12 && medical.start === 1 && premiumStart === 1) return person;
  const fraction = Math.max(0, medical.last - medical.start + 1) / 12;
  const premiumFraction = Math.max(0, medical.last - premiumStart + 1) / 12;
  return {...person, hsaQualifiedExpenses: fraction * (person.hsaQualifiedExpenses || 0),
    hsaQualifiedPremiums: premiumFraction * (person.hsaQualifiedPremiums || 0)};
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

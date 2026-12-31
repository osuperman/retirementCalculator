// Explicit eligibility inputs. Unknown facts are not affirmative eligibility.
import { ACCOUNT_DEFAULTS } from './accountRules.js';
import { fieldLabel, personName } from './fieldLabels.js';
import { missingInheritanceAmount } from './inheritances.js';
// Yearly bills of owning a home, at today's prices. They stop when it is sold.
export const HOME_COSTS = ['homeInsurance', 'homeSchoolTax', 'homePropertyTax', 'homeFees', 'homeRepairs'];

export const POLICY_DEFAULTS = {
  ...ACCOUNT_DEFAULTS,
  salaryConfirmed: false,
  healthcarePre65Zero: false,
  healthcarePost65Zero: false,
  scenarioVersion: 2,
  projectionStartYear: null,
  rothFirstContributionYear: null,
  rothConversions: [],
  hsaCoverage: 'unknown',
  hsaEligibleMonths: 12,
  medicareStartYear: null,
  medicareStartMonth: 1,
  workingExpenses: null,
  workingBudgetVersion: 2,
  flexibleCutRate: .10,
  flexibleTriggerRate: .15,
  ssReductionRate: 0,
  ssReductionYear: null,
  workingContribution: null,
  ssFirstEligibleMonth: null,
  survivorSsAge: 60,
  survivorSsMonth: 1,
  ssIncludesSpousal: false,
  primaryPremiumShare: 0.5,
  irmaaSingleYears: {},
  irmaaApprovedSingleYears: {},
  hsaPayroll: false,
  useHsaPayments: true,
  pastPlanPenaltyChecked: false,
  evenPayChecked: false,
  rmdAgeChecked: false,
  hsaQualifiedExpenses: 0,
  hsaQualifiedPremiums: 0,
  hsaPremiumType: 'none',
  acaEligible: false,
  acaAnnualPremium: 0,
  acaBenchmarkPremium: 0,
  acaCoverageMonths: 12,
  acaCoverageYear: null,
  historicalMagi: {},
  irmaaApprovedMagi: {},
  priorEmployerWages: null,
  rothCatchupAvailable: false,
  balanceRoth401k: 0,
  roth401kBasis: 0,
  roth401kFirstYear: null,
  retirementMonth: 1,
  ssBirthMonth: 1,
  ssClaimMonth: 1,
  ssMonthlyEarnings: {},
  ssPriorWithheldMonths: null,
  currentEmployerPlan: true,
  fivePercentOwner: false,
  taxableOrdinaryYield: 0,
  deathYear: null,
  deathMonth: 12,
  spouseInheritance: 'unknown',
  pensionSurvivorFraction: null,
  survivorSsAnnual: null,
  survivorBaseExpenses: null,
  qualifyingSurvivingSpouse: false,
  seppAccountAmount: 0,
  seppStartDate: '',
  birthDate: '',
  seppAnnualPayment: null,
  seppFirstYearProrate: false,
  seppModificationYear: null,
  seppRecaptureTax: null,
  seppRecaptureInterest: null,
  inheritedNyEligible: false,
};

export function validateFinancialFacts(raw) {
  const problem = (field, message) => Object.assign(new Error(message), {field});
  const range = (key,min,max) => problem(key, 'Enter a whole number from '+min+' to '+max+' for “'+fieldLabel(key)+'”.');
  const amount = key => problem(key, 'Enter 0 or more for “'+fieldLabel(key)+'”.');
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Invalid financial inputs');
  for (const [key, min, max] of [['ssFirstEligibleMonth',1,13],['survivorSsMonth',1,12],
    ['survivorSsAge',60,100],['workingBudgetVersion',1,2],['acaCoverageYear',1900,2200]]) {
    if (raw[key] != null && (!Number.isInteger(raw[key]) || raw[key]<min || raw[key]>max))
      throw range(key,min,max);
  }
  if(raw.monthlyRent!=null && (!Number.isFinite(raw.monthlyRent)||raw.monthlyRent<0||raw.monthlyRent>1e12))
    throw problem('monthlyRent','Enter monthly rent of $0 or more, up to $1 trillion.');
  if(raw.rentGrowth!=null && (!Number.isFinite(raw.rentGrowth)||raw.rentGrowth<0||raw.rentGrowth>1))
    throw problem('rentGrowth','Enter a rent increase from 0% to 100%.');
  for(const key of ['rentStartYear','rentEndYear']){
    const year=raw[key];
    if(year!=null && (!Number.isInteger(year)||year<1900||year>2450)) throw range(key,1900,2450);
  }
  if(raw.rentStartYear && raw.rentEndYear && raw.rentEndYear<raw.rentStartYear)
    throw problem('rentEndYear','The last rental year must be the same as or later than the first.');
  if (raw.primaryPremiumShare>1) throw problem('primaryPremiumShare','Enter the primary person’s share of the Marketplace premium from 0 to 1.');
  for (const [key,fallback] of Object.entries(POLICY_DEFAULTS)) {
    const value=raw[key];
    if (value === undefined) continue;
    if (fallback === null) {
      if (value !== null && (typeof value !== 'number' || !Number.isFinite(value) || value < 0)) throw amount(key);
    } else if (Array.isArray(fallback)) {
      if (!Array.isArray(value)) throw problem(key,'Use a plan export with a valid list for “'+fieldLabel(key)+'”.');
    } else if (typeof fallback === 'object') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw problem(key,'Use a plan export with yearly entries for “'+fieldLabel(key)+'”.');
      for (const entry of Object.values(value)) {
        const amounts=key==='ssMonthlyEarnings' ? entry : [entry];
        if (!Array.isArray(amounts) || (key==='ssMonthlyEarnings' && amounts.length!==12) || amounts.some(n=>typeof n!=='number' || !Number.isFinite(n) || n<0)) throw key==='ssMonthlyEarnings'
          ? problem(key,'Enter 12 monthly pay amounts for each year you add. Use 0 for months with no pay.') : amount(key);
      }
    } else if (raw.useHsaPayments===false && key.startsWith('hsaQualified') && Number.isFinite(value)) {
      // Hidden and not counted, so a bad amount must not block the plan. It is checked again when turned on.
    } else if (typeof value !== typeof fallback || (typeof value==='number' && (!Number.isFinite(value) || value<0))) throw typeof fallback==='number'
      ? amount(key) : problem(key,'Choose a valid option for “'+fieldLabel(key)+'”.');
  }
  for (const key of ['mortgageApr', 'healthInflation', 'destinationRate', 'investmentFee',
    'taxableStockWeight', 'employerStockWeight', 'iraStockWeight', 'rothStockWeight', 'hsaStockWeight']) {
    if (raw[key] != null && (!Number.isFinite(raw[key]) || raw[key] < 0 || raw[key] > 1)) throw problem(key,'Enter 0–100% for “'+fieldLabel(key)+'”.');
  }
  if (raw.includeInheritance !== undefined && typeof raw.includeInheritance !== 'boolean') throw new Error('Invalid inheritance setting');
  for (const key of ['inheritanceAmount', 'mortgageBalance', 'netProceeds', 'careCost', 'expenseAmount', 'withholding', ...HOME_COSTS,
    'annualQcd', 'spouseQcd', 'debtAnnualPayment', 'creditCardApr']) {
    if (raw[key] != null && (!Number.isFinite(raw[key]) || raw[key] < 0)) throw amount(key);
  }
  for (const key of ['expenseMonth', 'retirementMonth', 'ssBirthMonth', 'ssClaimMonth', 'medicareStartMonth']) {
    if (raw[key] != null && (!Number.isInteger(raw[key]) || raw[key] < 1 || raw[key] > 12)) throw range(key,1,12);
  }
  for (const key of ['inheritanceYear', 'saleYear', 'mortgageMonths', 'careYear', 'careYears', 'expenseYear', 'moveYear']) {
    if (raw[key] != null && (!Number.isInteger(raw[key]) || raw[key] < 0)) throw problem(key,'Enter a whole number of 0 or more for “'+fieldLabel(key)+'”.');
  }
  for (const [index,v] of (raw.rothConversions || []).entries()) {
    const conversion = (part,message) => Object.assign(problem('rothConversions',message),{index,part});
    if (!v || !Number.isInteger(v.year) || v.year<1998) throw conversion('year','Enter a whole tax year of 1998 or later for each past Roth conversion.');
    if (!Number.isFinite(v.amount) || v.amount<0) throw conversion('amount','Enter a Roth conversion amount of $0 or more.');
    if (v.taxableAmount!=null && (!Number.isFinite(v.taxableAmount) || v.taxableAmount<0 || v.taxableAmount>v.amount)) throw conversion('taxableAmount','Enter the part you paid tax on, from $0 up to the amount still in the account.');
  }
}

export function employerPlanRmd(person,age,year,balance,divisor) {
  return age >= person.rmdStartAge && (age >= person.retirementAge || person.currentEmployerPlan===false || person.fivePercentOwner===true) ? balance/divisor(age) : 0;
}

export function unsupportedNewSepp(person) {
  if (!person.useSepp || person.seppAnnualPayment != null) return false;
  const age = Number(person.seppStartDate?.slice(0,4))-Number(person.birthDate?.slice(0,4));
  const rate = person.seppRate ?? .05;
  return !Number.isFinite(age) || age<18 || age>=60 || rate<0 || rate>Math.max(.05,person.seppRateCeiling || 0);
}

export function seppSchedule(person,year,state,paymentFor) {
  const start = new Date(`${person.seppStartDate}T00:00:00Z`);
  const birth = new Date(`${person.birthDate}T00:00:00Z`);
  if (!person.useSepp || !Number.isFinite(+start) || !Number.isFinite(+birth) || !(person.seppAccountAmount>0)) return {payment:0,release:0,recapture:0};
  const five = new Date(start);five.setUTCFullYear(five.getUTCFullYear()+5);
  const age595 = new Date(birth);age595.setUTCMonth(age595.getUTCMonth()+714);
  const end = new Date(Math.max(+five,+age595));
  if (!state.initialized && year>=start.getUTCFullYear()) {
    if (unsupportedNewSepp(person) || (start.getUTCFullYear()<year && person.seppAnnualPayment==null))
      return {payment:0,release:0,recapture:0};
    state.initialized = true;
    state.balance = Math.min(person.seppAccountAmount,state.available);
    state.allocation = state.balance;
    const startAge = start.getUTCFullYear()-birth.getUTCFullYear();
    const rate = person.seppRate ?? .05;
    state.payment = person.seppAnnualPayment ?? paymentFor(state.balance,rate,startAge);
  }
  if (!state.initialized) return {payment:0,release:0,recapture:0};
  if (year > end.getUTCFullYear() || (person.deathYear != null && year>person.deathYear) || (person.seppModificationYear != null && year>=person.seppModificationYear)) {
    const release = state.balance;state.balance=0;
    return {payment:0,release,recapture:year===person.seppModificationYear ? Math.max(0,person.seppRecaptureTax || 0)+Math.max(0,person.seppRecaptureInterest || 0) : 0};
  }
  const fraction = Math.min(aliveFraction(person,year),year===start.getUTCFullYear() && person.seppFirstYearProrate ? (12-start.getUTCMonth())/12 : 1);
  const payment = Math.min(state.balance,state.payment*fraction);
  state.balance -= payment;
  return {payment,release:0,recapture:0};
}

export function aliveFraction(person,year,ss=false) {
  if (person.deathYear == null || year < person.deathYear) return 1;
  if (year > person.deathYear) return 0;
  return Math.max(0,Math.min(12,(person.deathMonth ?? 12)-(ss ? 1 : 0)))/12;
}

export function transferSpousalAccounts(from,to,fromRoth,toRoth,fromPlan,toPlan) {
  to.bTradIra += from.bTradIra + from.b401k;
  to.iraBasis=(to.iraBasis||0)+(from.iraBasis||0); from.iraBasis=0;
  from.bTradIra = 0; from.b401k = 0;
  for (const key of ['bRoth','bHsa']) {to[key]+=from[key];from[key]=0;}
  toRoth.contribBasis += fromRoth.contribBasis; fromRoth.contribBasis=0;
  toRoth.vintages.push(...fromRoth.vintages);fromRoth.vintages=[];
  toRoth.vintages.sort((a,b)=>a.year-b.year);
  toRoth.firstYear = [toRoth.firstYear,fromRoth.firstYear].filter(y=>y!=null).sort((a,b)=>a-b)[0] ?? null;
  toPlan.balance += fromPlan.balance; toPlan.basis += fromPlan.basis;
  toPlan.firstYear = [toPlan.firstYear,fromPlan.firstYear].filter(y=>y!=null).sort((a,b)=>a-b)[0] ?? null;
  fromPlan.balance=0;fromPlan.basis=0;
}

// Older plans use zero for an empty healthcare field. Keep numeric inputs
// for the calculation and remember when someone deliberately entered $0.
export function healthcareAmount(person, key) {
  const amount = person[key];
  return amount === 0 && !person[key+'Zero'] ? null : amount;
}

// When this assumption applies, the form shows the box that confirms it.
export const countsPastPlanPenalty = p => p.currentEmployerPlan===false && p.balance401k>0 && p.currentAge<60;

export function fullRetirementAgeForBirthYear(birthYear) {
  if (birthYear >= 1960) return 67;
  if (birthYear >= 1955) return 66 + (birthYear - 1954) * (2 / 12);
  return 66;
}

// Pay can lower benefits only in months before full retirement age. Use the projection's
// dates. It spreads part-time pay over the whole of its last year.
function paidWhileOnBenefits(p,other,startYear) {
  const month = (year,m) => year*12+m-1;
  const birth = startYear-p.currentAge;
  const died = q => q.deathYear == null ? Infinity : month(q.deathYear,q.deathMonth ?? 12);
  const claim = q => month(startYear-q.currentAge+Math.max(62,Math.min(70,q.ssAge ?? 67)),firstClaimMonth(q));
  const birthday = month(birth,p.ssBirthMonth || 1);
  const retires = month(birth+p.retirementAge,p.retirementMonth || 1);
  const jobs = [], benefits = [];
  if (p.salaryIncome>0) jobs.push([0,retires]);
  if (p.partTimeIncome>0 && p.partTimeYears>0) jobs.push([retires,Math.ceil((retires+12*p.partTimeYears)/12)*12]);
  if (p.ssIncome>0) benefits.push([claim(p),Infinity]);
  else if (other?.ssIncome>0 && !p.ssIncludesSpousal) benefits.push([Math.max(claim(p),claim(other)),died(other)]);
  if (other && (p.survivorSsAnnual ?? other.ssIncome)>0)
    benefits.push([Math.max(died(other),birthday+60*12,month(birth+(p.survivorSsAge ?? 60),p.survivorSsMonth ?? 1)),Infinity]);
  const now = month(startYear,1);
  const last = Math.min(birthday+Math.round(fullRetirementAgeForBirthYear(birth)*12),died(p));
  return jobs.some(([start,stop]) => benefits.some(([from,to]) => Math.max(now,start,from)<Math.min(stop,to,last)));
}

export function financialNotices(inputs,rows=[],includeAdvisories=true) {
  const couple = inputs.mode === 'couple';
  const people = couple ? [inputs.couple.primary,inputs.couple.spouse] : [inputs];
  const shared = couple ? inputs.couple.shared : inputs;
  const startYear=shared.projectionStartYear ?? new Date().getFullYear();
  const notices=[];
  const death = person => (person?.deathYear ?? Infinity)*12 + (person?.deathMonth || 12);
  const through = rows.at(-1)?.year ?? Math.max(...people.map(p=>startYear+p.planThroughAge-p.currentAge));
  const add = message => {if(!notices.includes(message))notices.push(message);};
  for (const [i,p] of people.entries()) {
    const owner = couple ? `${p.name || (i===0?'Primary':'Spouse')}: ` : '';
    if (countsPastPlanPenalty(p) && !p.pastPlanPenaltyChecked) add(owner+'Money in a past employer’s plan may be free of the 10% early-withdrawal penalty. To be safe, we assume the penalty applies.');
    if (includeAdvisories && p.balanceRoth>0 && p.rothFirstContributionYear == null) add(owner+'The year you first put money in a Roth IRA is missing. We assume it is the first year of this plan.');
    if (p.useSepp && p.seppAnnualPayment == null && ((p.seppRate ?? .05)>Math.max(.05,p.seppRateCeiling || 0) || (p.seppRate ?? .05)<0))
      add(owner+'The interest rate for your early payments (SEPP) is outside the allowed range, so we can’t work out your plan. Use 5% or less, or enter a higher federal limit you have confirmed.');
    if (p.useSepp && p.seppAnnualPayment == null && p.seppStartDate && p.birthDate) {
      const startAge = +p.seppStartDate.slice(0,4)-Number(p.birthDate.slice(0,4));
      if(startAge<18 || startAge>=60) add(owner+'New early payments (SEPP) must start between ages 18 and 59. We can’t work out your plan until you change the dates.');
    }
    if (includeAdvisories && p.contribRothIra>0 && !p.iraRothEligible) add(owner+'Your yearly Roth IRA contributions are not counted yet. Under “Additional contributions and account rules”, confirm that your income lets you add to a Roth IRA.');
    if (includeAdvisories && p.balanceInherited>0 && p.inheritedRelationship!=='spouse' && p.inheritedPayoutRule==='lifeExpectancy' && p.inheritedDeathYear>=2020 && !p.inheritedEligibleBeneficiary)
      add(owner+'Check that you can take lifetime payments from your inherited account. Most people who are not the husband or wife must empty it within 10 years.');
    if (includeAdvisories && p.rmdOverride && !p.rmdAgeChecked) add(owner+'You changed the age when required withdrawals start. Check that it is right for your accounts.');
    if (p.balanceRoth401k>0 && p.roth401kFirstYear == null) add(owner+'The year you first put Roth money in your work plan is missing. Some withdrawals may be taxed.');
    if (includeAdvisories && p.currentAge < p.retirementAge && !(p.salaryIncome > 0) && (p.contrib401k > 0 || p.contribMatch > 0 || p.contribHsa > 0))
      add(owner+'Your salary is missing or zero. Without it, we can’t count your workplace contributions, employer match or HSA contributions.');
    if (p.contrib401k>24500 && p.currentAge>=50 && p.priorEmployerWages == null) add(owner+'What this employer paid you last year is missing. We need it to know if your catch-up contributions after age 50 must be Roth.');
    if (p.contribHsa>0 && p.hsaCoverage==='unknown') add(owner+'Your HSA health plan is not entered. New HSA contributions are not counted yet.');
    if (p.useHsaPayments!==false && p.balanceHsa>0 && (p.healthcarePre65>0 || p.healthcarePost65>0) && !(p.hsaQualifiedExpenses>0 || p.hsaQualifiedPremiums>0)) add(owner+'The health costs your HSA can pay are not entered. We assume your HSA pays none of them tax-free.');
    if (p.useSepp && (!p.birthDate || !p.seppStartDate || !(p.seppAccountAmount>0))) add(owner+'Early payments (SEPP) need a date of birth, a first payment date and an account amount. We can’t work out your plan until you enter them.');
    if (p.useSepp && p.seppStartDate && Number(p.seppStartDate.slice(0,4))<startYear && p.seppAnnualPayment == null) add(owner+'Your early payments (SEPP) have already started, so we need the yearly amount. Check that you have followed the payment schedule.');
    if (p.seppModificationYear != null && (p.seppRecaptureTax == null || p.seppRecaptureInterest == null)) add(owner+'The tax or interest you owe for changing your early payments (SEPP) is missing. We can’t work out your plan until you enter it.');
    const other = people[1-i];
    if (couple && death(p)<death(other) && p.deathYear<=through) {
      if (p.spouseInheritance!=='own' && (rows.length ? rows.some(r=>r.excludedEstate>0) :
        p.balance401k || p.balanceTradIra || p.balanceHsa || p.balanceRoth || p.balanceRoth401k))
        add(owner+'Choose what happens to this person’s retirement accounts when they die. We can’t work out your plan until you do.');
      if (p.pensionIncome>0 && p.pensionSurvivorFraction==null) add(owner+'The share of the pension the surviving spouse keeps is missing. We assume the pension stops.');
      if (p.useSepp) add(owner+'Early payments (SEPP) follow different rules after a death. Ask a tax professional about that year.');
    }
    if (death(other)<death(p) && other.deathYear<=through && p.survivorSsAnnual==null && other.ssIncome>0)
      add(owner+'The survivor benefit from Social Security is our estimate. Ask Social Security for your real amount and enter it.');
    if (p.deathYear != null && p.deathYear<startYear+p.retirementAge-p.currentAge) add(owner+'This person dies before they retire in this plan. Check what your household would spend, and if the pension would pay the surviving spouse.');
    if (!p.evenPayChecked && !Object.keys(p.ssMonthlyEarnings || {}).length && paidWhileOnBenefits(p,other,startYear)) add(owner+'Working while you get Social Security can lower your benefit. We spread your pay evenly over the year. Enter pay by month for a closer estimate.');
    const enrollment = p.medicareStartYear ?? startYear + 65 - p.currentAge;
    const needsHistory = [startYear,startYear+1].some(year => year <= through && year >= enrollment &&
      year*12 + (year===enrollment ? p.medicareStartMonth || 1 : 1) <= death(p) &&
      shared.historicalMagi?.[year-2] == null && shared.irmaaApprovedMagi?.[year] == null);
    if (needsHistory) add(owner+'Your income for one or both of the last two years is missing. Medicare uses it to set extra charges. We use the current year’s income instead.');
  }
  // Only a partly filled schedule needs an extra review item. The setup
  // checklist already asks whether entirely absent coverage applies.
  if (includeAdvisories && rows.length) {
    const periods = people.flatMap((p,i) => {
      const prefix = couple ? personName(inputs, i===0?'primary':'spouse') + ': ' : '';
      const before = rows.some(r => r.schedule?.medical?.[i]?.beforeMonths > 0);
      const after = rows.some(r => {
        const medical = r.schedule?.medical?.[i];
        return medical && medical.afterStart <= medical.last;
      });
      return [
        before && { amount:healthcareAmount(p,'healthcarePre65'), message:prefix+'Healthcare costs before Medicare are missing.' },
        after && { amount:healthcareAmount(p,'healthcarePost65'), message:prefix+'Healthcare costs with Medicare are missing.' },
      ].filter(Boolean);
    });
    if (periods.some(period=>period.amount!=null)) {
      for (const period of periods) if (period.amount==null)
        add(period.message+' The projection uses $0 for this estimate. Enter a yearly amount or enter 0 if you expect no costs.');
    }
  }
  if (includeAdvisories && shared.inheritances?.some(missingInheritanceAmount))
    add('An inheritance you selected has no amount. Enter an amount above $0 or uncheck “Include in calculations”.');
  if (shared.useAcaSubsidyEstimate && (!shared.acaEligible || !(shared.acaAnnualPremium>0 && shared.acaBenchmarkPremium>0))) add('Marketplace premium assistance is on, but some answers are missing. Fill them in or turn off the estimate.');
  if (couple && death(people[0])!==death(people[1]) && people.some(p=>p.deathYear != null && p.deathYear<=through) && shared.survivorBaseExpenses==null) add('Yearly spending for the surviving spouse is missing. We assume it stays the same as for two people.');
    const working = people.some(p=>p.currentAge < p.retirementAge || (p.currentAge === p.retirementAge && p.retirementMonth>1));
  if (includeAdvisories && working && shared.workingBudgetVersion===1)
    add('This saved plan uses an older rule for leftover pay. Review it in Spending.');
  else if (includeAdvisories && people.every(p=>p.currentAge<p.retirementAge || (p.currentAge===p.retirementAge && p.retirementMonth>1)) && shared.workingExpenses == null)
    add('What you spend while working is not entered. We assume your leftover pay covers it. Enter it under Spending → Everyday costs and healthcare before retirement.');
  if (includeAdvisories && shared.debtAnnualPayment > 0 && shared.debtAnnualPayment < (shared.creditCardDebt || 0) * (shared.creditCardApr || 0))
    add('Your yearly card payment may be less than the interest. If so, your card debt will keep growing.');
  if (includeAdvisories && couple && people.some((p,i)=>!p.ssIncludesSpousal && p.ssIncome < people[1-i].ssIncome/2))
    add('We added a spousal benefit, based on the other person’s Social Security. Check with Social Security that you can get it and when.');
  for (const row of rows) if(row.calculationNotice)add(`${row.year}: ${row.calculationNotice}`);
  return notices;
}

export function catchupSplit(person, age, year, applied, inflation, base) {
  const threshold = year >= 2027 ? 155000*(1+inflation)**(year-2027) : 150000;
  const mandatory = year >= 2026 && age >= 50 && (person.priorEmployerWages ?? 0) > threshold;
  const roth = mandatory ? Math.max(0,applied-base) : 0;
  return {pretax:applied-roth,roth:person.rothCatchupAvailable ? roth : 0,disallowed:person.rothCatchupAvailable ? 0 : roth};
}

export function planRothEarnings(amount, account, age, year) {
  if (!account || amount <= 0) return 0;
  if (age >= 59.5 && account.firstYear != null && year-account.firstYear>=5) return 0;
  return amount*Math.max(0,1-account.basis/Math.max(1,account.balance));
}

export function initialRothLayers(person,startYear=person.projectionStartYear ?? new Date().getFullYear()) {
  const balance = Math.max(0, person.balanceRoth || 0);
  const contribBasis = Math.max(0,person.rothBasis || 0);
  const vintages = (person.rothConversions || []).map(v => ({
    year: Number(v.year), amount: Math.max(0, Number(v.amount) || 0),
    taxableAmount: Math.max(0, Number(v.taxableAmount ?? v.amount) || 0),
  })).sort((a,b) => a.year-b.year).map(v => ({...v,taxableAmount:Math.min(v.amount,v.taxableAmount)}));
  const grouped=[];
  for (const v of vintages) {
    const previous=grouped.find(x=>x.year===v.year);
    if(previous) {previous.amount+=v.amount;previous.taxableAmount+=v.taxableAmount;}
    else grouped.push(v);
  }
  return {contribBasis, vintages:grouped, firstYear:person.rothFirstContributionYear ?? (balance>0 ? startYear:null), knownEmpty:balance===0};
}

export function rothQualified(age, year, layers) {
  return age >= 59.5 && layers?.firstYear != null && year - layers.firstYear >= 5;
}

export function hsaEligibleFraction(person, age, year) {
  if (!['self','family'].includes(person.hsaCoverage)) return 0;
  let months = Math.max(0, Math.min(12, person.hsaEligibleMonths ?? 12));
  const medicareYear = person.medicareStartYear ?? (year + 65 - age);
  if (year > medicareYear) return 0;
  if (year === medicareYear) months = Math.min(months, (person.medicareStartMonth ?? 1)-1);
  return months/12;
}

export function coupleHsaRooms(primary,spouse,pAge,sAge,year,selfBase,familyBase,primaryApplied=0) {
  const p=hsaEligibleFraction(primary,pAge,year),s=hsaEligibleFraction(spouse,sAge,year);
  const family=Math.max(primary.hsaCoverage==='family'?p:0,spouse.hsaCoverage==='family'?s:0);
  const pool=familyBase*family+selfBase*(Math.max(0,p-family)+Math.max(0,s-family));
  const pCatch=pAge>=55?1000*p:0,sCatch=sAge>=55?1000*s:0;
  const pBase=familyBase*Math.min(p,family)+selfBase*Math.max(0,p-family);
  const sBase=familyBase*Math.min(s,family)+selfBase*Math.max(0,s-family);
  return {primary:pBase+pCatch,spouse:Math.min(sBase,Math.max(0,pool-Math.max(0,primaryApplied-pCatch)))+sCatch};
}

export function qualifiedHsaExpenses(person, age, inflMult, totalHealthcare) {
  const premiumsAllowed = ['cobra','unemployment'].includes(person.hsaPremiumType) ||
    (person.hsaPremiumType === 'medicare' && age >= 65);
  return Math.min(Math.max(0,totalHealthcare), Math.max(0,
    (Number(person.hsaQualifiedExpenses || 0) + (premiumsAllowed ? Number(person.hsaQualifiedPremiums || 0) : 0))*inflMult));
}

export function coupleQualifiedHsa(primaryBalance,spouseBalance,primary,spouse,primaryAge,spouseAge,inflMult,totalHealthcare) {
  const medical=Math.max(0,(primary.hsaQualifiedExpenses || 0)+(spouse.hsaQualifiedExpenses || 0))*inflMult;
  const premium = (p,ownerAge) => (['cobra','unemployment'].includes(p.hsaPremiumType) || (p.hsaPremiumType==='medicare' && ownerAge>=65)) ? Math.max(0,p.hsaQualifiedPremiums || 0)*inflMult : 0;
  // The age restriction follows the HSA owner, who can pay either spouse's premiums.
  const oldest = Math.max(primaryAge,spouseAge);
  const total = Math.min(Math.max(0,totalHealthcare),medical+premium(primary,oldest)+premium(spouse,oldest));
  const primaryCap=medical+premium(primary,primaryAge)+premium(spouse,primaryAge);
  const pDraw=Math.min(primaryBalance,primaryCap,total);
  const spouseCap=medical+premium(primary,spouseAge)+premium(spouse,spouseAge);
  const sDraw=Math.min(spouseBalance,spouseCap,Math.max(0,total-pDraw));
  return {primary:pDraw,spouse:sDraw,total:pDraw+sDraw};
}

export function historicalMagi(person) {
  return {...(person.historicalMagi || {})};
}

export function distributionYears(inputs, startYear) {
  const people = inputs.mode === 'couple' ? [inputs.couple.primary,inputs.couple.spouse] : [inputs];
  const first = Math.max(startYear,Math.min(...people.map(p => startYear+p.retirementAge-p.currentAge)));
  const last = Math.max(...people.map(p => startYear+p.planThroughAge-p.currentAge));
  return Math.max(0,last-first+1);
}

export function annualReturn(returns,index,fallback,firstYearOverride) {
  // Explicit paths take precedence over a saved deterministic stress test.
  if (returns == null) return index === 0 ? firstYearOverride ?? fallback : fallback;
  if (!Number.isFinite(returns[index])) throw new RangeError(`Missing investment return for distribution year ${index+1}`);
  return Math.max(-1,returns[index]);
}

// Ages are the ages attained during the calendar year; monthly earnings may
// override the annual equal-month allocation in the FRA/first benefit year.
// The claim month is a calendar month in the year the selected age is reached.
// A claim before the 62nd birthday is deferred to the first eligible month.
export function firstClaimMonth(person) {
  const month = Math.max(1, Math.min(12, person.ssClaimMonth ?? 1));
  const eligible = person.ssFirstEligibleMonth ?? (person.ssBirthMonth ? person.ssBirthMonth + 1 : 1);
  return person.ssAge <= 62 ? Math.max(month, person.ssBirthMonth ?? 1, eligible) : month;
}

export function benefitClaimAge(person) {
  const age = Math.max(62, Math.min(70, person.ssAge ?? 67));
  const offset = firstClaimMonth(person) - (person.ssBirthMonth ?? 1);
  return Math.min(70, Math.max(62, age + offset / 12));
}

export function socialSecurityTest(person, age, year, fra, wages, inflation) {
  const birthMonth = Math.max(1,Math.min(12,person.ssBirthMonth ?? 1));
  const fraTotalMonths = Math.round(fra*12)+birthMonth-1;
  const fraAge = Math.floor(fraTotalMonths/12);
  const fraMonth = fraTotalMonths%12+1;
  const beforeFraMonths = age < fraAge ? 12 : age === fraAge ? fraMonth-1 : 0;
  // SSA Automatic Determinations. Index only beyond the latest published year.
  const [lower,higher] = year>=2027 ? [25560,67920] : year===2025 ? [23400,62160] : [24480,65160];
  const limit = (age === fraAge ? higher : lower) * (1+inflation)**Math.max(0,year-2027);
  const supplied = person.ssMonthlyEarnings?.[year];
  const earnings = Array.isArray(supplied) && supplied.length === 12 ? supplied : Array(12).fill(wages/12);
  const coveredWages = age === fraAge ? earnings.slice(0,beforeFraMonths).reduce((a,b)=>a+b,0) : wages;
  const testAmount = beforeFraMonths > 0 ? Math.max(0,coveredWages-limit)/(age === fraAge ? 3 : 2) : 0;
  return {beforeFraMonths, testAmount, earnings, supplied, limit};
}

export function socialSecurityCredit(earlyMonths, withheldMonths) {
  const reduction = months => 1-Math.min(36,months)*5/900-Math.max(0,months-36)*5/1200;
  return earlyMonths > 0 ? reduction(Math.max(0,earlyMonths-withheldMonths))/reduction(earlyMonths) : 1;
}

export function socialSecurityPaid(person, age, year, fra, entitlement, wages, inflation, history) {
  const {beforeFraMonths, testAmount, earnings, supplied, limit} = socialSecurityTest(person,age,year,fra,wages,inflation);
  const claimAge = Math.max(62,Math.min(70,person.ssAge ?? 67));
  const firstMonth = age === claimAge ? firstClaimMonth(person) : 1;
  const lastMonth = Math.round(aliveFraction(person,year,true)*12);
  const claimedMonths = Math.max(0,lastMonth+1-firstMonth);
  const earlyMonths = Math.max(0,Math.round((fra-benefitClaimAge(person))*12));
  const monthly = entitlement/12;
  const annual = monthly*claimedMonths;
  let withheld = Math.min(monthly*Math.max(0,Math.min(lastMonth,beforeFraMonths)-firstMonth+1),testAmount);
  if (age === claimAge && Array.isArray(supplied)) {
    // Special first-year rule pays each wholly retired month regardless of
    // wages before retirement. Inputs here are covered W-2 wages only.
    const payable = earnings.slice(firstMonth-1,lastMonth).reduce((sum,w,i)=>sum+((firstMonth+i)>beforeFraMonths || w<=limit/12 ? monthly : 0),0);
    withheld = Math.min(withheld,Math.max(0,annual-payable));
  }
  history.withheldMonths += monthly > 0 ? Math.min(claimedMonths,Math.ceil(withheld/monthly)) : 0;
  const adjustment = socialSecurityCredit(earlyMonths, history.withheldMonths);
  const postFraClaimedMonths = Math.max(0,lastMonth+1-Math.max(firstMonth,beforeFraMonths+1));
  const adjustedAnnual = annual+postFraClaimedMonths*monthly*(adjustment-1);
  return {paid:Math.max(0,adjustedAnnual-withheld),withheld,entitlement:adjustedAnnual,testAmount};
}

import { jointDivisor } from './jointLife.js';

export const ACCOUNT_DEFAULTS = {
  contribTradIra:0, contribRothIra:0, contribTaxable:0, contributionGrowth:'flat',
  tradIraBasis:0, iraRothEligible:false, rmdOverride:false, spouseSoleIra:false,
  spouseSole401k:false, inheritedEligibleBeneficiary:false, inheritedSpouseUniform:false,
  seppRateCeiling:null, reinvestSurplus:false, stepUpShare:0,
};

export function contributionScale(person,inflationFactor,salaryFactor=inflationFactor) {
  return person.contributionGrowth==='salary' ? salaryFactor :
    person.contributionGrowth==='inflation' ? inflationFactor : 1;
}

// Only nondeductible IRA deposits are supported here. For a direct Roth contribution
// require the user to confirm the requested amount fits their MAGI-based allowance.
export function extraSaving(person,age,year,work,scale,salary,funding,inflation) {
  const requested = key => Math.max(0,person[key]||0)*work*scale;
  const growth = (1+inflation)**Math.max(0,year-2027);
  const limit = year<=2025 ? 7000+(age>=50?1000:0) :
    500*Math.round(15*growth)+(age>=50 ? 100*Math.round(11*growth):0);
  const disposable = Math.max(0,salary-funding.applied401k-funding.appliedHsa-funding.fica);
  const room = Math.min(limit,disposable);
  const ira = Math.min(requested('contribTradIra'),room);
  const roth = person.iraRothEligible ? Math.min(requested('contribRothIra'),room-ira) : 0;
  const taxable = Math.min(requested('contribTaxable'),disposable-ira-roth);
  return {ira,roth,taxable,total:ira+roth+taxable,
    requested:requested('contribTradIra')+requested('contribRothIra')+requested('contribTaxable')};
}

export function creditExtraSaving(savings, account, layers, year, recovered = 0) {
  account.bTradIra += savings.ira;
  // Form 8606 line 14. A distribution can recover this year's deposit too.
  account.iraBasis = Math.max(0, (account.iraBasis || 0) + savings.ira - recovered);
  account.bRoth += savings.roth;
  layers.contribBasis += savings.roth;
  if (savings.roth && layers.firstYear == null) layers.firstYear = year;
}

export function accountDivisor(person, age, spouseAge, plan, fallback) {
  const eligible = plan ? person.spouseSole401k : person.spouseSoleIra;
  return eligible && age-spouseAge>10 ? (jointDivisor(age,spouseAge) ?? fallback(age)) : fallback(age);
}

export function basisSold(amount, balance, basis) {
  return balance>0 ? Math.min(1,amount/balance)*basis : 0;
}

// An unused cost in one contract or spouse's IRA cannot offset a different
// taxpayer's or contract's taxable proceeds. Older rows only hold aggregates.
function taxablePositions(positions, balance, basis) {
  if (!positions?.length) return Math.max(0, (balance || 0) - (basis || 0));
  return positions.reduce((sum, item) => sum + Math.max(0, item.balance - item.basis), 0);
}

export function afterTaxWealth(end, exitRate, inflation, startYear) {
  const deferred = end.k401 + taxablePositions(end.iraOwners,end.tradIra,end.iraBasis) +
    taxablePositions(end.inheritedContracts,end.inherited,end.inheritedBasisEnd);
  return (end.total-deferred*exitRate/100)/(1+inflation)**(end.year-startYear+1);
}

// Form 8606 combined annual distribution and conversion ratio. The projected
// year-end balance is after growth and any new nondeductible deposit.
export function iraRecovery(balance,basis,distributed,rate=0,deposit=0,scheduled=0,scheduledEnd=0) {
  // The SEPP IRA is isolated for withdrawal access but shares the owner's
  // Form 8606 ratio. Its payment is exempt from the early distribution tax.
  const paid = distributed + scheduled;
  if (!(paid>0) || !(basis+deposit>0)) return 0;
  const yearEnd = Math.max(0,balance-distributed)*(1+rate)+deposit+scheduledEnd;
  return paid*Math.min(1,(basis+deposit)/(paid+yearEnd));
}

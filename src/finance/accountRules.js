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

export function creditExtraSaving(savings, account, layers, year) {
  account.bTradIra += savings.ira;
  account.iraBasis = (account.iraBasis || 0)+savings.ira;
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

export function afterTaxWealth(end, exitRate, inflation, startYear) {
  const deferred = end.k401 + Math.max(0,end.tradIra-(end.iraBasis||0)) +
    Math.max(0,(end.inherited||0)-(end.inheritedBasisEnd||0));
  return (end.total-deferred*exitRate/100)/(1+inflation)**(end.year-startYear+1);
}

// Form 8606 combined annual distribution and conversion ratio. The projected
// year-end balance is after growth and any new nondeductible deposit.
export function iraRecovery(balance,basis,distributed,rate=0,deposit=0) {
  if (!(distributed>0) || !(basis+deposit>0)) return 0;
  const yearEnd = Math.max(0,balance-distributed)*(1+rate)+deposit;
  return distributed*Math.min(1,(basis+deposit)/(distributed+yearEnd));
}

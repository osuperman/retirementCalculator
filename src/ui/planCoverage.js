import { PERSONAL_DEFAULTS } from '../finance/engine.js';
import { openingInheritance } from '../finance/inheritances.js';
import { HOME_COSTS } from '../finance/policy.js';
import { healthcareHeading, taxSettingsTitle } from './navigation.js';

export const coverageKeys=['basics','savings','income','spending','healthcare','taxes','special','budget'];
export const coverageKey=(id,mode)=>id==null?null:'retirement-coverage-v1:'+JSON.stringify([id,mode]);

export function readCoverage(raw) {
  const data=JSON.parse(raw ?? '{}');
  return Object.fromEntries(coverageKeys.filter(key=>['na','confirmed','estimate'].includes(data?.[key])).map(key=>[key,data[key]]));
}

const positive=(obj,keys)=>keys.some(key=>obj[key]>0);
const matchesDefaults=(obj,keys)=>keys.every(k=>obj[k]===PERSONAL_DEFAULTS[k]);

// Equal values alone cannot tell us who entered them, particularly after import.
// Keep user confirmations separate from the automatic checks and financial notices.
export function planCoverage(inputs,notes={},invalid=false) {
  const couple=inputs.mode==='couple';
  const shared=couple?inputs.couple.shared:inputs;
  const people=couple?[inputs.couple.primary,inputs.couple.spouse]:[inputs];
  const balances=['balance401k','balanceTradIra','balanceRoth','balanceHsa','balanceRoth401k','balanceInherited'];
  const savings=positive(shared,['balanceCash','balanceTaxable','balanceInherited']) || people.some(p=>positive(p,balances))
    || (!invalid && openingInheritance(shared,shared.projectionStartYear)>0);
  const needsPay=people.some(p=>(p.retirementAge>p.currentAge || (p.retirementAge===p.currentAge && p.retirementMonth>1)) &&
    !p.salaryConfirmed && !p.salaryIncome);
  const income=people.some(p=>positive(p,['salaryIncome','ssIncome','pensionIncome','partTimeIncome']));
  const base=shared.baseExpenses>0;
  const before=people.filter(p=>{
    const start=Math.max(p.currentAge,p.retirementAge);
    const coverage=p.medicareStartYear!=null ? p.currentAge+p.medicareStartYear-shared.projectionStartYear : 65;
    const firstMonth=p.retirementAge<p.currentAge ? 1 : (p.retirementMonth || 1);
    const gap=start<coverage || (start===coverage && firstMonth<p.medicareStartMonth);
    return gap && start<=p.planThroughAge && !p.healthcarePre65;
  });
  const health=people.some(p=>positive(p,['healthcarePre65','healthcarePost65']));
  const special=shared.inheritances?.length>0 || shared.inheritanceAmount>0 && shared.includeInheritance!==false || shared.ssReductionRate>0 || shared.retirementShockRate!=null;
  const otherLoans=!!(shared.propertyDebt?.properties?.length || shared.propertyDebt?.debts?.length);
  const housing=otherLoans || positive(shared,[...HOME_COSTS,'monthlyRent','mortgageBalance','expenseAmount','careCost','creditCardDebt']) || !!shared.saleYear || !!shared.moveYear;
  const defaults=matchesDefaults(shared,['inflation','postReturn','preReturn']);
  const taxDefaults=matchesDefaults(shared,['taxableOrdinaryYield']) && !shared.acaEligible &&
    !Object.keys(shared.irmaaApprovedMagi || {}).length && !Object.keys(shared.historicalMagi || {}).length;
  const rows=[];
  function add(id,name,detail,{missing=false,defaulted=false,optional=false,page=id}={}) {
    const choice=!optional && notes[id]==='na' ? undefined : notes[id];
    const accepted=choice==='confirmed' || (optional && choice==='na');
    const required=missing && !(optional && accepted);
    const status=required?'Needs attention':optional && choice==='na'?'Doesn’t apply':
      choice==='confirmed'?'Confirmed':choice==='estimate'?'Your estimate':
      defaulted?'Check defaults':missing?'Needs attention':optional?'Check if relevant':'Entered';
    rows.push({id,name,detail,status,attention:required || (!accepted && !choice && defaulted),optional,page});
  }
  add('basics','Ages and assumptions',invalid?'There’s a problem with the projection. Check any warnings before relying on these numbers.':
    defaults?'Growth and inflation match the starting assumptions. See whether they fit your plan.':'Check your ages and how quickly you expect prices and investments to grow.',
    {missing:invalid,defaulted:defaults});
  add('savings','Accounts & contributions',savings?'Check that each balance appears only once.':'Your starting balances are all zero. Is that what you intended?',
    {missing:!savings,optional:!savings});
  add('income','Income',needsPay?'The plan includes working years without confirmed pay. Check your salary or confirm you won’t receive one.':
    income?'Review pay, pensions and when benefits begin.':'You haven’t included pay, Social Security or a pension.',
    {missing:needsPay || !income,optional:!income && !needsPay});
  add('spending','Retirement spending',base?'Review everyday costs in Spending. The plan adds other bills separately.':
    'Your everyday retirement budget is zero. Add a spending estimate before relying on the forecast.',{missing:!base});
  add('healthcare',healthcareHeading,before.length?
    'You have retirement years before Medicare with no health costs entered. Check how you’ll pay for coverage then.':
    health?'Check premiums and what you expect to pay out of pocket.':'You haven’t included healthcare costs. Check whether someone else covers them.',
    {missing:before.length>0 || !health,optional:before.length>0 || !health,page:'spending'});
  add('taxes',taxSettingsTitle,taxDefaults?
    'Some tax and insurance settings match the starting values. Check your filing status and any past income the plan needs.':
    'Check your filing status and any income used for healthcare costs.',{defaulted:taxDefaults});
  add('special','Inheritances & other changes',special?'Check the timing and amounts of any unusual events.':'Only include an inheritance or a benefit cut if you want to model it.',{optional:!special});
  add('budget','Housing, care and large costs',otherLoans?'Review your property costs and scheduled loan payments.':
    housing?'Check the timing of large bills and any remaining debt.':'If you have a mortgage or expect care costs, include them here.',{optional:!housing,page:'spending'});
  return rows;
}

import { PERSONAL_DEFAULTS } from '../finance/engine.js';
import { openingInheritance } from '../finance/inheritances.js';
import { HOME_COSTS } from '../finance/policy.js';
import { confirmedZeroSpending, hasRetirementSpending } from './planStories.js';
import { healthcareHeading, taxSettingsTitle } from './navigation.js';
import { healthcarePeriods } from './healthcareDates.js';
import { personName } from '../finance/fieldLabels.js';

export const coverageKeys=['basics','savings','income','spending','healthcare','taxes','special','budget'];
export const coverageKey=(id,mode)=>id==null?null:'retirement-coverage-v1:'+JSON.stringify([id,mode]);

export function readCoverage(raw) {
  const data=JSON.parse(raw ?? '{}');
  return Object.fromEntries(coverageKeys.filter(key=>['na','confirmed','estimate'].includes(data?.[key])).map(key=>[key,data[key]]));
}

const positive=(obj,keys)=>keys.some(key=>obj[key]>0);
const matchesDefaults=(obj,keys)=>keys.every(k=>obj[k]===PERSONAL_DEFAULTS[k]);

export function healthcareCoverage(inputs) {
  const couple = inputs.mode === 'couple';
  const missing = [];
  let entered = 0;
  for (const owner of couple ? ['primary','spouse'] : ['individual']) {
    const person = couple ? inputs.couple[owner] : inputs;
    const periods = healthcarePeriods(inputs,person);
    if (!periods) return {missing:[], invalid:true};
    for (const {amount,key,label,from} of periods) {
      if (amount != null) entered++;
      else {
        const name = couple ? personName(inputs,owner)+' · ' : '';
        missing.push({owner,fields:[key],label:name+'Costs '+label+' from '+from});
      }
    }
  }
  return {missing, entered, partial:entered > 0 && missing.length > 0};
}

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
  const base=hasRetirementSpending(inputs);
  const health=healthcareCoverage(inputs);
  const special=shared.inheritances?.length>0 || shared.inheritanceAmount>0 && shared.includeInheritance!==false || shared.ssReductionRate>0 || shared.retirementShockRate!=null;
  const otherLoans=!!(shared.propertyDebt?.properties?.length || shared.propertyDebt?.debts?.length);
  const housing=otherLoans || positive(shared,[...HOME_COSTS,'monthlyRent','mortgageBalance','expenseAmount','careCost','creditCardDebt']) || !!shared.saleYear || !!shared.moveYear;
  const defaults=matchesDefaults(shared,['inflation','postReturn','preReturn']);
  const taxDefaults=matchesDefaults(shared,['taxableOrdinaryYield']) && !shared.acaEligible &&
    !Object.keys(shared.irmaaApprovedMagi || {}).length && !Object.keys(shared.historicalMagi || {}).length;
  const rows=[];
  function add(id,name,detail,{missing=false,partial=false,targets,defaulted=false,optional=false,page=id}={}) {
    const choice=!optional && notes[id]==='na' ? undefined : notes[id];
    const accepted=choice==='confirmed' || (optional && choice==='na');
    const required=missing && !(optional && accepted);
    const status=partial?'Partly entered':required?'Needs attention':optional && choice==='na'?'Doesn’t apply':
      choice==='confirmed'?'Confirmed':choice==='estimate'?'Your estimate':
      defaulted?'Check defaults':missing?'Needs attention':optional?'Check if relevant':'Entered';
    rows.push({id,name,detail,status,attention:required || (!accepted && !choice && defaulted),optional,page,targets});
  }
  add('basics','Basics',invalid?'There’s a problem with the projection. Check any warnings before relying on these numbers.':
    defaults?'Growth and inflation match the starting assumptions. See whether they fit your plan.':'Check your ages and how quickly you expect prices and investments to grow.',
    {missing:invalid,defaulted:defaults});
  add('savings','Accounts & contributions',savings?'Check that each balance appears only once.':'Your starting balances are all zero. Is that what you intended?',
    {missing:!savings,optional:!savings});
  add('income','Income',needsPay?'The plan includes working years without confirmed pay. Check your salary or confirm you won’t receive one.':
    income?'Review pay, pensions and when benefits begin.':'You haven’t included pay, Social Security or a pension.',
    {missing:needsPay || !income,optional:!income && !needsPay});
  add('spending','Everyday costs in retirement',confirmedZeroSpending(shared)
    ? 'You confirmed $0 a year for everyday retirement costs. The plan adds other bills separately.'
    : base ? 'Review everyday costs in Spending. The plan adds other bills separately.'
    : shared.baseExpenses>0 ? 'Your budget doesn’t include any costs during retirement. Check your category dates and spending phases.'
    : 'Enter your everyday retirement spending or confirm $0 in Spending before relying on the forecast.',{missing:!base});
  add('healthcare',healthcareHeading,health.invalid ? 'Check your ages and Medicare start dates.' :
    !health.entered && (notes.healthcare==='na' || notes.healthcare==='confirmed') ? 'The projection uses $0 for your healthcare estimates.' :
    health.missing.length ? 'Missing yearly estimates. '+health.missing.map(item=>item.label).join('. ')+'.' :
    health.entered ? 'Check premiums and what you expect to pay out of pocket.' : 'There are no retired months in this plan.',
    {missing:health.invalid || health.missing.length>0, partial:health.partial, targets:health.missing,
      optional:!health.invalid && !health.entered, page:'spending'});
  add('taxes',taxSettingsTitle,taxDefaults?
    'Some tax and insurance settings match the starting values. Check your filing status and any past income the plan needs.':
    'Check your filing status and any income used for healthcare costs.',{defaulted:taxDefaults});
  add('special','Inheritances & other changes',special?'Check the timing and amounts of any unusual events.':'Only include an inheritance or a benefit cut if you want to model it.',{optional:!special});
  add('budget','Housing, care and large costs',otherLoans?'Review your property costs and scheduled loan payments.':
    housing?'Check the timing of large bills and any remaining debt.':'If you have a mortgage or expect care costs, include them here.',{optional:!housing,page:'spending'});
  return rows;
}

import { PERSONAL_DEFAULTS, SAMPLE_INPUTS, defaultRmdStartAge, getContributionLimits, normalizeInputs, updatePerson } from '../finance/engine.js';
import { inputError } from '../finance/inputValidation.js';
import { previewMode } from './householdSetup.js';

export const samplePlanName = 'Retire at ' + SAMPLE_INPUTS.retirementAge;
export const samplePlanAction = 'Restart with the “' + samplePlanName + '” sample';

function timing({currentAge,retirementAge,planThroughAge},label) {
  if (![currentAge,retirementAge,planThroughAge].every(age=>Number.isInteger(age) && age>=1 && age<=125))
    throw Error(label+' needs three whole ages from 1 to 125.');
  if (planThroughAge < Math.max(currentAge,retirementAge))
    throw Error('The last age for '+label.toLowerCase()+' must cover both the current age and retirement.');
  return {currentAge,retirementAge,planThroughAge,rmdOverride:false,
    rmdStartAge:defaultRmdStartAge(currentAge,PERSONAL_DEFAULTS.projectionStartYear)};
}

// Keep sample assets and income out of a new personal plan. Rate assumptions
// stay at the planner's editable defaults and the original sample stays intact.
export function startPlan(primary,spouse) {
  const first=timing(primary,spouse?'The first person':'Your plan');
  const single=normalizeInputs({...PERSONAL_DEFAULTS,...first});
  let plan=single;
  if (spouse) {
    plan=previewMode(single,'couple').next;
    plan.couple.spouse={...plan.couple.spouse,...timing(spouse,'The second person')};
  }
  const issue=inputError(plan);
  if (issue) throw Error(issue);
  return plan;
}

const working=person=>person.currentAge<person.retirementAge;

// A few round numbers in the planner's own fields, so each one can be refined
// later. Savings start as a pre-tax 401(k). Yearly saving fills this year's
// 401(k) limit first, and the brokerage account takes the rest.
function roughAmounts(person,{savings,pay,saving,social}) {
  const year=PERSONAL_DEFAULTS.projectionStartYear;
  const next={...person,balance401k:savings,ssIncome:social};
  if (!working(person)) return next;
  const contrib401k=Math.min(saving,getContributionLimits(person.currentAge,year).k401Employee);
  return {...updatePerson(next,{salaryIncome:pay},year),contrib401k,contribTaxable:saving-contrib401k};
}

export function roughPlan(primary,spouse,spending) {
  for (const person of [primary,spouse]) if (person && working(person) && person.saving>person.pay)
    throw Error('Enter yearly saving that is no more than the pay it comes from.');
  const plan=startPlan(primary,spouse);
  const rough=spouse ? {...plan,couple:{
    primary:roughAmounts(plan.couple.primary,primary),spouse:roughAmounts(plan.couple.spouse,spouse),
    shared:{...plan.couple.shared,baseExpenses:spending}}}
    : {...roughAmounts(plan,primary),baseExpenses:spending};
  const issue=inputError(rough);
  if (issue) throw Error(issue);
  return rough;
}

import { PERSONAL_DEFAULTS, SAMPLE_INPUTS, defaultRmdStartAge, normalizeInputs } from '../finance/engine.js';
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

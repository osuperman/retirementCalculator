import { DEFAULT_INPUTS, defaultRmdStartAge, normalizeInputs } from '../finance/engine.js';
import { inputError } from '../finance/inputValidation.js';
import { previewMode } from './householdSetup.js';

function timing({currentAge,retirementAge,planThroughAge},label) {
  if (![currentAge,retirementAge,planThroughAge].every(age=>Number.isInteger(age) && age>=1 && age<=125))
    throw Error(label+' needs three whole ages from 1 to 125.');
  if (planThroughAge < Math.max(currentAge,retirementAge))
    throw Error('The last age for '+label.toLowerCase()+' must cover both the current age and retirement.');
  return {currentAge,retirementAge,planThroughAge,rmdOverride:false,
    rmdStartAge:defaultRmdStartAge(currentAge,DEFAULT_INPUTS.projectionStartYear)};
}

// Keep sample assets and income out of a new personal plan. Rate assumptions
// stay at the planner's editable defaults and the original sample stays intact.
export function startPlan(primary,spouse) {
  const first=timing(primary,spouse?'The first person':'Your plan');
  const single=normalizeInputs({...DEFAULT_INPUTS,...first,
    balanceCash:0,balanceTaxable:0,balance401k:0,balanceTradIra:0,balanceRoth:0,balanceHsa:0,
    contrib401k:0,contribMatch:0,contribHsa:0,ssIncome:0,baseExpenses:0,
    healthcarePre65:0,healthcarePost65:0,
  });
  let plan=single;
  if (spouse) {
    plan=previewMode(single,'couple').next;
    plan.couple.spouse={...plan.couple.spouse,...timing(spouse,'The second person')};
  }
  const issue=inputError(plan);
  if (issue) throw Error(issue);
  return plan;
}

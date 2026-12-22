import { simulatePlan, fmtMoneyFull, PROJECTION_START_YEAR } from '../finance/engine.js';
import { NumericField } from './PlannerWorkspace.jsx';

const inputClass = 'mt-1 block w-full max-w-sm rounded-lg border border-slate-300 bg-white p-2 font-normal';

export default function WorkingBudget({inputs, results, update}) {
  const couple = inputs.mode === 'couple';
  const plan = couple ? inputs.couple.shared : inputs;
  const people = couple ? [inputs.couple.primary,inputs.couple.spouse] : [inputs];
  const legacy = plan.workingBudgetVersion === 1;
  const start = plan.projectionStartYear ?? PROJECTION_START_YEAR;
  const working = people.some(p=>p.currentAge<p.retirementAge ||
    (p.currentAge===p.retirementAge && p.retirementMonth>1));
  const preview = legacy && working && results.yearlyData.length ? simulatePlan(couple ?
    {...inputs,couple:{...inputs.couple,shared:{...plan,workingBudgetVersion:2}}} :
    {...inputs,workingBudgetVersion:2}) : null;
  return <section data-review-owner={couple ? 'shared' : 'individual'} data-settings-title="Working budget" className="my-4 rounded border border-slate-200 bg-white p-3 text-sm space-y-2">
    <label className="block font-semibold">Starting balances as of January 1
      <NumericField className={inputClass} value={start} min={2025} max={2150} step={1} onValue={update('projectionStartYear')} />
    </label>
    <p className="text-xs text-slate-600">The projection includes all of {start}. Use ages reached during {start}. For a midyear review, enter opening balances for this year or use estimated balances and ages for the next year.</p>
    {working && legacy && <div data-review-field="workingBudgetVersion" className="bg-amber-50 p-3 text-amber-950">
      <strong>Review the salary rule for this saved plan</strong>
      <p>The prior rule saves excess salary only after the first retirement. The updated rule saves specified contributions in every working year and pays scheduled bills from wages first.</p>
      {preview?.yearlyData.length>0 && <p>Estimated final assets with the previous salary rule {fmtMoneyFull(results.summary.portfolioAtEnd)}. With the updated rule {fmtMoneyFull(preview.summary.portfolioAtEnd)}. Both estimates include the other calculation updates.</p>}
      <button type="button" className="mt-2 underline font-semibold" onClick={()=>update('workingBudgetVersion')(2)}>Use the updated working budget</button>
    </div>}
    {working && !legacy && <details>
      <summary className="font-semibold cursor-pointer">Working budget · {plan.workingExpenses == null ? 'Specified savings' : 'Full budget'}</summary>
      <p className="my-2">Salary pays payroll tax, income tax, contributions, card payments and scheduled expenses. Working costs and household contributions below are annual amounts in today’s dollars.</p>
      <label className="block">Living costs while working ($)
        <NumericField className={inputClass} nullable min={0} step={1} value={plan.workingExpenses} placeholder="Unknown" onValue={update('workingExpenses')}/>
      </label>
      <p className="my-2 text-xs">Include working healthcare and exclude separately scheduled costs. Enter an amount, including zero, to save the remaining income automatically after bills. The retirement budget replaces this amount at the first retirement.</p>
      {plan.workingExpenses == null && <>
        <label className="block">Salary available for household costs after the first retirement ($)
          <NumericField className={inputClass} nullable min={0} step={1} value={plan.workingContribution} placeholder="Up to the modeled budget" onValue={update('workingContribution')}/>
        </label>
        <p className="mt-2 text-xs">With working costs blank, unassigned pay is spent outside the plan. Only your specified savings count. The household contribution is prorated for months worked. Blank allows wages to cover the modeled budget.</p>
      </>}
    </details>}
  </section>;
}

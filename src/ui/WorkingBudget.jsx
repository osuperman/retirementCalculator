import { simulatePlan, fmtMoneyFull, PROJECTION_START_YEAR } from '../finance/engine.js';
import { NumericField } from './PlannerWorkspace.jsx';

const inputClass = 'mt-1 block w-full max-w-sm rounded-lg border border-slate-300 bg-white p-2 font-normal disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500';

export default function WorkingBudget({inputs, results, update}) {
  const couple = inputs.mode === 'couple';
  const plan = couple ? inputs.couple.shared : inputs;
  const people = couple ? [inputs.couple.primary,inputs.couple.spouse] : [inputs];
  const legacy = plan.workingBudgetVersion === 1;
  const start = plan.projectionStartYear ?? PROJECTION_START_YEAR;
  const working = people.some(p=>p.currentAge<p.retirementAge ||
    (p.currentAge===p.retirementAge && p.retirementMonth>1));
  const costsKnown = plan.workingExpenses != null;
  // A single person has pay after retiring only when they stop partway through a year.
  const showPayForBills = couple || plan.retirementMonth>1;
  const preview = legacy && working && results.yearlyData.length ? simulatePlan(couple ?
    {...inputs,couple:{...inputs.couple,shared:{...plan,workingBudgetVersion:2}}} :
    {...inputs,workingBudgetVersion:2}) : null;
  return <section data-review-owner={couple ? 'shared' : 'individual'} data-settings-title="Working budget" className="my-4 rounded border border-slate-200 bg-white p-3 text-sm space-y-2">
    <label className="block font-semibold">Year your plan starts
      <NumericField className={inputClass} value={start} min={2025} max={2150} step={1} onValue={update('projectionStartYear')} />
    </label>
    <p className="help-note">Enter your account balances as of January 1, {start}, and the age {couple ? 'each of you reaches' : 'you reach'} during {start}. Partway through the year? You can start with next year instead and estimate your balances.</p>
    {working && legacy && <div data-review-field="workingBudgetVersion" className="bg-amber-50 p-3 text-amber-950">
      <strong>Review the salary rule for this saved plan</strong>
      <p>This plan was saved with an older rule, which kept leftover pay only after the first retirement. The new rule adds the savings you entered in every working year and uses your pay for bills first.</p>
      {preview?.yearlyData.length>0 && <p>Money left at the end of your plan: {fmtMoneyFull(results.summary.portfolioAtEnd)} with the old rule, {fmtMoneyFull(preview.summary.portfolioAtEnd)} with the new rule.</p>}
      <button type="button" className="mt-2 underline font-semibold" onClick={()=>update('workingBudgetVersion')(2)}>Use the updated working budget</button>
    </div>}
    {working && !legacy && <details>
      <summary className="font-semibold cursor-pointer">Working budget · {costsKnown ? 'Leftover pay is saved' : 'Leftover pay is spent'}</summary>
      <p className="my-2">What happens to {couple ? 'your household’s pay' : 'your pay'} before {couple ? 'the first of you retires' : 'you retire'}. Taxes, the savings you entered, and debt payments come out first. Enter yearly amounts at today’s prices.</p>
      <label data-review-field="workingExpenses" className="block">What you spend in a year while working ($)
        <NumericField className={inputClass} nullable min={0} step={1} value={plan.workingExpenses} placeholder="Not sure? Leave blank" aria-describedby="working-costs-note" onValue={update('workingExpenses')}/>
      </label>
      <div id="working-costs-note" className="help-note">
        <p><strong>If you enter a number:</strong> we subtract it from your pay and save whatever is left. A number that is too low makes your plan look better than it is.</p>
        <p><strong>If you leave it blank:</strong> we assume you spend all of your leftover pay. Only the savings you entered are added.</p>
        <p>Include health costs. Leave out home, care and one-time costs you entered under “Home, care and big costs”. After {couple ? 'the first retirement' : 'you retire'}, your retirement spending is used instead.</p>
      </div>
      {showPayForBills && <>
        <label className="mt-4 block">{couple ? 'After one of you retires, how much of the other’s pay goes to bills? ($)' : 'In the year you retire, how much of your pay goes to retirement bills? ($)'}
          <NumericField className={inputClass} nullable min={0} step={1} disabled={costsKnown} value={plan.workingContribution} placeholder={costsKnown ? 'Not used' : 'As much as the bills need'} aria-describedby="pay-for-bills-note" onValue={update('workingContribution')}/>
        </label>
        <p id="pay-for-bills-note" className="help-note">{costsKnown
          ? <><strong>This box is not used right now.</strong> You entered what you spend while working, so pay covers the bills first and the rest is saved. To use this box, clear the one above.</>
          : 'Leave blank to use as much pay as the bills need. If you enter less, savings cover the rest of the bills. For part of a year, we use only that part of the amount.'}</p>
      </>}
    </details>}
  </section>;
}

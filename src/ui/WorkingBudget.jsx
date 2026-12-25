import { useEffect, useRef, useState } from 'react';
import { simulatePlan, fmtMoneyFull, PROJECTION_START_YEAR } from '../finance/engine.js';
import { NumericField } from './PlannerWorkspace.jsx';
import { ageLabel } from './yearLabels.js';

const inputClass = 'mt-1 block w-full max-w-sm rounded-lg border border-slate-300 bg-white p-2 font-normal disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500';

// Shown on Basics, next to the ages it applies to.
export function PlanStartYear({inputs, update}) {
  const couple = inputs.mode === 'couple';
  const start = (couple ? inputs.couple.shared : inputs).projectionStartYear ?? PROJECTION_START_YEAR;
  return <div data-settings-title="Year your plan starts" className="my-4 rounded border border-slate-200 bg-white p-3 text-sm space-y-2">
    <label className="block font-semibold">Year your plan starts
      <NumericField className={inputClass} value={start} min={2025} max={2150} step={1} onValue={update('projectionStartYear')} />
    </label>
    <p className="help-note">{start} · {ageLabel(start,inputs)}. Enter your January 1 balances and the age {couple ? 'each of you reaches' : 'you reach'} during that year. Partway through the year? You can start with next year instead and estimate your balances.</p>
  </div>;
}

export default function WorkingBudget({inputs, results, update, onTest}) {
  const [updated, setUpdated] = useState(false);
  const done = useRef(null);
  useEffect(() => { if (updated) done.current?.focus(); }, [updated]);
  const couple = inputs.mode === 'couple';
  const plan = couple ? inputs.couple.shared : inputs;
  const people = couple ? [inputs.couple.primary,inputs.couple.spouse] : [inputs];
  const legacy = plan.workingBudgetVersion === 1;
    const working = people.some(p=>p.currentAge<p.retirementAge ||
    (p.currentAge===p.retirementAge && p.retirementMonth>1));
  const costsKnown = plan.workingExpenses != null;
  // A single person has pay after retiring only when they stop partway through a year.
  const showPayForBills = couple || plan.retirementMonth>1;
  const preview = legacy && working && results.yearlyData.length ? simulatePlan(couple ?
    {...inputs,couple:{...inputs.couple,shared:{...plan,workingBudgetVersion:2}}} :
    {...inputs,workingBudgetVersion:2}) : null;
  if (!working) return null;
  return <div data-review-owner={couple ? 'shared' : 'individual'}><section data-settings-title="Working budget" data-review-field={legacy ? 'workingBudgetVersion' : undefined} className="my-4 rounded-lg border border-slate-200 bg-white p-4 text-sm space-y-2">
    <h3 tabIndex={-1} className="text-base font-bold">Working budget{!legacy && ` · ${costsKnown ? 'Leftover pay is saved' : 'Leftover pay is spent'}`}</h3>
    {legacy && <div className="rounded bg-amber-50 p-3 text-amber-950 space-y-2">
      <strong>This plan needs one quick update</strong>
      <p>An earlier version handled leftover pay differently. Updating counts your planned contributions each year you work and uses pay to cover bills first. Your results may change.</p>
      {preview?.yearlyData.length>0 && <p>Money left at age {results.yearlyData.at(-1)?.age}, when your plan ends: {fmtMoneyFull(results.summary.portfolioAtEnd)} with the old rule, {fmtMoneyFull(preview.summary.portfolioAtEnd)} with the new rule.</p>}
      <button type="button" className="primary-action" onClick={()=>{ update('workingBudgetVersion')(2); setUpdated(true); }}>Update my working budget</button>
    </div>}
        {updated && !legacy && <div ref={done} tabIndex={-1} role="status" className="rounded border border-emerald-200 bg-emerald-50 p-3 text-emerald-950">
      <strong>Your working budget is updated.</strong> Check the numbers below, then save your plan. <button type="button" className="font-semibold underline" onClick={onTest}>Go to the market test</button>
    </div>}
    {!legacy && <div>
      <p className="my-2">What happens to {couple ? 'your household’s pay' : 'your pay'} before {couple ? 'the first of you retires' : 'you retire'}. Taxes, the contributions you entered, and debt payments come out first. Enter yearly amounts at today’s prices.</p>
      <label data-review-field="workingExpenses" className="block">What you spend in a year while working ($)
        <NumericField className={inputClass} nullable min={0} step={1} value={plan.workingExpenses} placeholder="Not sure? Leave blank" aria-describedby="working-costs-note" onValue={update('workingExpenses')}/>
      </label>
      <div id="working-costs-note" className="help-note">
        <p><strong>Enter your yearly spending</strong> and we’ll add any remaining pay to your portfolio. Underestimating your spending could make your projected portfolio look too large.</p>
        <p><strong>Leave it blank</strong> if you’re unsure. We’ll assume you spend your leftover pay and count only the contributions you entered.</p>
        <p>Include health costs. Leave out home, care and one-time costs you entered under “Home, care and big costs”. After {couple ? 'the first retirement' : 'you retire'}, your retirement spending is used instead.</p>
      </div>
      {showPayForBills && <>
        <label className="mt-4 block">{couple ? 'After one of you retires, how much of the other’s pay goes to bills? ($)' : 'In the year you retire, how much of your pay goes to retirement bills? ($)'}
          <NumericField className={inputClass} nullable min={0} step={1} disabled={costsKnown} value={plan.workingContribution} placeholder={costsKnown ? 'Not used' : 'As much as the bills need'} aria-describedby="pay-for-bills-note" onValue={update('workingContribution')}/>
        </label>
        <p id="pay-for-bills-note" className="help-note">{costsKnown
          ? <><strong>This box is not used right now.</strong> You entered what you spend while working, so pay covers the bills first and the rest is saved. To use this box, clear the one above.</>
          : 'Leave this blank to cover as much as you can from pay. If you enter a smaller amount, your accounts cover the rest. For a partial year, we use the same fraction of the amount.'}</p>
      </>}
        </div>}
    </section></div>;
}

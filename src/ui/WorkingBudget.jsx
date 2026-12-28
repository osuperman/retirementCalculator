import { useEffect, useRef, useState } from 'react';
import { simulatePlan, fmtMoneyFull, PROJECTION_START_YEAR } from '../finance/engine.js';
import { NumericField } from './PlannerWorkspace.jsx';
import { ageLabel } from './yearLabels.js';
import { workingSection } from './navigation.js';
import { AnnualExpenses } from './AnnualExpenses.jsx';
import { EditSummary } from './EditSummary.jsx';
import { moneyRole } from './moneyRoles.js';

const inputClass = 'mt-1 block w-full max-w-sm rounded-lg border border-slate-300 bg-white p-2 font-normal disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500';

// Shown on Basics, next to the ages it applies to.
export function PlanStartYear({inputs, update}) {
  const couple = inputs.mode === 'couple';
  const start = (couple ? inputs.couple.shared : inputs).projectionStartYear ?? PROJECTION_START_YEAR;
  return <details data-settings-title="Year your plan starts" className="my-4 text-sm space-y-2">
    <EditSummary>Year your plan starts · {start}</EditSummary>
    <label className="block font-semibold">Year your plan starts
      <NumericField className={inputClass} value={start} min={2025} max={2150} step={1} onValue={update('projectionStartYear')} />
    </label>
    <p className="help-note">{start} · {ageLabel(start,inputs)}. Enter your January 1 balances and the age {couple ? 'each of you reaches' : 'you reach'} during that year. Partway through the year? You can start with next year instead and estimate your balances.</p>
  </details>;
}

export default function WorkingBudget({inputs, results, update, onApply, onTest}) {
  const [updated, setUpdated] = useState(false);
  const done = useRef(null);
  useEffect(() => { if (updated) done.current?.focus(); }, [updated]);
  const couple = inputs.mode === 'couple';
  const plan = couple ? inputs.couple.shared : inputs;
  const people = couple ? [inputs.couple.primary,inputs.couple.spouse] : [inputs];
  const legacy = plan.workingBudgetVersion === 1;
  const working = people.some(p=>p.currentAge<p.retirementAge ||
    (p.currentAge===p.retirementAge && p.retirementMonth>1));
  const beforeRetirement=people.every(p=>p.currentAge<p.retirementAge ||
    (p.currentAge===p.retirementAge && p.retirementMonth>1));
  const costsKnown = plan.workingExpenses != null;
  // A single person has pay after retiring only when they stop partway through a year.
  const showPayForBills = couple || plan.retirementMonth>1;
  const preview = legacy && working && results.yearlyData.length ? simulatePlan(couple ?
    {...inputs,couple:{...inputs.couple,shared:{...plan,workingBudgetVersion:2}}} :
    {...inputs,workingBudgetVersion:2}) : null;
  if (!working) return null;
  return <>
    <h3>{beforeRetirement ? 'Before retirement' : 'While one of you still works'}</h3>
    <details data-review-owner={couple ? 'shared' : 'individual'} data-settings-title={beforeRetirement ? workingSection : 'Pay available for household bills'} className="my-4 text-sm space-y-2">
    {legacy || beforeRetirement || (showPayForBills && !costsKnown) ? <EditSummary>
      <span>{beforeRetirement ? workingSection : 'Pay available for household bills'}{legacy ? ' · Update needed' : beforeRetirement && costsKnown ? <> · <span data-money={moneyRole(plan.workingExpenses,'out')}>{fmtMoneyFull(plan.workingExpenses)}</span> a year</> : ''}</span>
    </EditSummary> : <summary>Pay available for household bills</summary>}
    {legacy && <div data-review-field="workingBudgetVersion" className="rounded bg-amber-50 p-3 text-amber-950 space-y-2">
      <strong>This plan needs one quick update</strong>
      <p>An earlier version handled leftover pay differently. Updating counts your planned contributions each year you work and uses pay to cover bills first. Your results may change.</p>
      {preview?.yearlyData.length>0 && <p>Money left at age {results.yearlyData.at(-1)?.age}, when your plan ends: {fmtMoneyFull(results.summary.portfolioAtEnd)} with the old rule, {fmtMoneyFull(preview.summary.portfolioAtEnd)} with the new rule.</p>}
      <button type="button" className="primary-action" onClick={()=>{ update('workingBudgetVersion')(2); setUpdated(true); }}>Update my working budget</button>
    </div>}
    {updated && !legacy && <div ref={done} tabIndex={-1} role="status" className="rounded border border-emerald-200 bg-emerald-50 p-3 text-emerald-950">
      <strong>Your working budget is updated.</strong> Check the numbers below, then save your plan. <button type="button" className="font-semibold underline" onClick={onTest}>Go to the market test</button>
    </div>}
    {!legacy && <div>
      {beforeRetirement ? <AnnualExpenses {...{inputs,onApply}} field="workingExpenses"/> :
        <p>One of you has already retired. Everyday costs in retirement now cover the household.</p>}
      {showPayForBills && !costsKnown && <>
        <label className="mt-4 block">{couple ? 'After one of you retires, how much of the other’s pay goes to bills? ($)' : 'In the year you retire, how much of your pay goes to retirement bills? ($)'}
          <NumericField className={inputClass} nullable min={0} step={1} value={plan.workingContribution} placeholder="As much as the bills need" aria-describedby="pay-for-bills-note" onValue={update('workingContribution')}/>
        </label>
        <p id="pay-for-bills-note" className="mt-2">
          Leave blank to use all available pay for bills. Your accounts cover the rest. For a partial year, we use the same fraction of the amount.</p>
      </>}
        </div>}
    </details></>;
}

import { rateLabel } from './useSpendingSearch.js';

const money = amount => amount.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const percent = p => (p*100).toFixed(1)+'%';

export function SpendingEstimate({search, summary}) {
  const amount = search?.amount;
  return <div className="text-sm mt-3 mb-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-slate-700" aria-live="polite">
    <strong>Annual lifestyle spending · today’s dollars</strong>
    {!search ? <p>Checking spending levels…</p> : search.status==='missing' || search.error ?
      <p>Resolve missing plan details before estimating spending.</p> : <>
      <p>{amount!=null ? <><strong>{money(amount)}</strong> was the highest funded amount tested{search.status==='capped'?' and reached the search limit':''}.</> :
        'No funded amount was confirmed on this grid.'}
        {search.unresolved>0 && ' Some spending levels could not be resolved. The maximum is unknown.'}
        {search.zeroFailed && ' The zero-lifestyle case still had an unpaid bill.'}</p>
      <p className="text-xs mt-1">Fixed budget with steady returns through the plan horizon. Checks $500 increments up to {money(search.cap)}. Healthcare is separate. No legacy or market-risk buffer is required. A different budget can change premium assistance.</p>
    </>}
    {summary.calculationValid===false && <p className="mt-1 text-amber-800">The current projection needs review. {summary.modelNotices?.[0]}</p>}
    {summary.fullRetirementYear && <p className="mt-1 text-xs">First full retirement year · {summary.fullRetirementYear} · {summary.fullWithdrawalRate==null?'No opening portfolio':percent(summary.fullWithdrawalRate)+' withdrawn from opening assets'}.</p>}
  </div>;
}

// Replaces results that hold no information because runs were rejected.
export function RiskBlocked({blockers, partial = false, onSetting, onReview}) {
  return <div role="status" className="mb-4 rounded border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
    <h3 className="text-base font-bold">{partial ? 'Some market tests could not be completed' : 'We can’t test this plan yet'}</h3>
    {blockers.length ? <>
      <p className="mt-1">{blockers.length === 1 ? 'One setting needs' : `${blockers.length} settings need`} your attention first. This does not mean your plan is failing.</p>
      <ul className="mt-3 space-y-3">{blockers.map(item => <li key={item.owner+item.fields[0]}>
        <p>{item.message}</p>
        <button type="button" className="min-h-11 font-semibold text-indigo-700 underline" aria-label={`Go to this setting: ${item.message}`} onClick={() => onSetting(item)}>Go to this setting</button>
      </li>)}</ul>
      <p className="mt-2">Then come back here and run the test again.</p>
    </> : <>
      <p className="mt-1">The tax calculation could not find an answer in any of the market tests, so there is no result to show. This does not mean your plan is failing.</p>
      <button type="button" className="min-h-11 font-semibold text-indigo-700 underline" onClick={onReview}>Review your financial details</button>
    </>}
  </div>;
}

export function RiskSummary({result}) {
  return <div className="mb-4 text-sm" aria-live="polite">
    <div className="grid grid-cols-2 gap-3">{[['If you spend the same every year',result.fixed],['If you spend less after a bad year',result.flexible]].map(([title,b])=>
      <div className="p-3 rounded border border-slate-200" key={title}>{title}
        <strong className="block text-lg">Lasted in {rateLabel(b)} of tests</strong>
        <span className="text-xs">{b?.sampling ? 'Other random markets would usually give '+b.sampling.map(percent).join(' to ') : 'This is a range because some tests could not be finished'}</span>
      </div>)}</div>
    {result.cutCount>0 && <p className="mt-2">With the second choice, spending was cut in {result.cutCount} of {result.numSims} tests. In those tests, the cuts lasted {result.avgCutYears.toFixed(1)} years on average and added up to {money(result.avgCutDollars)} in future dollars.</p>}
    <p className="help-note">Both choices use the same random markets. Real life can turn out better or worse than any of these tests.</p>
  </div>;
}

export function RiskRules({inputs,onChange}) {
  const plan = inputs.mode==='couple' ? inputs.couple.shared : inputs;
  const set = changes => onChange(inputs.mode==='couple'
    ? {...inputs,couple:{...inputs.couple,shared:{...plan,...changes}}} : {...inputs,...changes});
  return <section data-settings-title="Possible spending and Social Security cuts" className="rounded-lg border border-slate-200 bg-white p-4 text-sm">
    <h2 className="font-semibold">Possible spending and Social Security cuts</h2>
    <p className="help-note">If your savings drop a lot in one year, the plan can cut your everyday spending the next year. Money you take out counts as part of the drop. Health costs, debt payments and one-time costs are never cut. “What if markets fall?” uses this if “Spend less after a bad year” is ticked.</p>
    <div className="grid gap-3 sm:grid-cols-2">
      {[['flexibleTriggerRate','How big a drop starts the cut',.15],['flexibleCutRate','How much to cut spending',.1],['ssReductionRate','Cut to Social Security',0]].map(([key,label,value])=>
        <label key={key}>{label} (%)<input className="block border rounded p-2 w-full" type="number" min="0" max="100" step="any" value={+((plan[key]??value)*100).toFixed(6)}
          onChange={e=>set({[key]:Number(e.target.value)/100})}/></label>)}
      <label>Year the Social Security cut starts<input type="number" className="block border rounded p-2 w-full" placeholder="No cut" value={plan.ssReductionYear??''} onChange={e=>set({ssReductionYear:e.target.value?Number(e.target.value):null})}/></label>
    </div>
    {plan.ssReductionRate>0 && !plan.ssReductionYear && <p role="alert" className="help-note">Enter the year the cut starts, or it won’t be used.</p>}
    <p className="help-note">Use this to see what happens if Social Security pays less than promised. Leave it at 0 for full benefits.</p>
  </section>;
}

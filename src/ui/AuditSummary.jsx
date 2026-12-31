import { yearLabel, ageLabel } from './yearLabels.js';
import { rateLabel } from './useSpendingSearch.js';
import { SectionRow } from './SectionRow.jsx';
import { cutsSummary } from './sectionSummaries.js';
import { SpendingCutResults } from './SpendingCutResults.jsx';
import { EverydayComparison } from './SpendingPreviews.jsx';
import { spendingLevels } from './spendingPreviews.js';
import { fieldLabel } from '../finance/fieldLabels.js';

const money = amount => amount.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const percent = p => (p*100).toFixed(1)+'%';

const needsReview = (summary, search) => summary.calculationValid === false || search?.status === 'missing';

// The answer beside the Summary headline. SpendingTest below it explains the test.
export function SpendingEstimate({search, summary, age, onSpending, onReview, hasShock, detailed, preview}) {
  const amount = search?.amount;
  const review = needsReview(summary, search);
  const tested = search && !search.error && !review;
  const budget = !detailed && spendingLevels(preview.inputs, preview.results, search)?.levels[0];
  return <section className="spending-answer" aria-live="polite">
    <h4>{hasShock ? 'Spending after the market shock' : 'Spending with steady returns'}</h4>
    <div className="spending-budget">
      {tested && amount!=null ? <strong className="spending-estimate">{money(amount)} a year{search.status==='capped'?' or more':''}</strong> :
        <p>{!search ? 'Checking spending levels…' : search.error ? 'We couldn’t estimate your spending limit. Check your spending details and try again.' :
          review ? 'Some details are missing. Fill them in to see this number.' : 'We couldn’t find a yearly amount that works.'}</p>}
      <button className="text-action print:hidden" onClick={review ? onReview : onSpending}>
        {review ? 'Open Things to check' : detailed ? 'Edit spending' : 'Edit annual amount'}
      </button>
    </div>
    <p>
      {tested && amount!=null && (detailed ? 'The highest annual budget that covered your bills in this test, before phase adjustments. Each category changes by the same percentage.' :
        `At this spending level, you could cover your bills through age ${age} in this test.`)}
      {tested && search.unresolved>0 && ' We couldn’t work out some amounts, so the real limit may be different.'}
      {tested && search.zeroFailed && ' Even with everyday spending set to $0, your plan still shows a shortfall.'}
      {!review && budget && ` ${budget.label} ${money(budget.annual)}.`}
    </p>
  </section>;
}

export function SpendingTest({search, rows, summary, hasShock, preview}) {
  const review = needsReview(summary, search);
  return <section>
    {!review && <EverydayComparison preview={preview}/>}
    {!review && search && !search.error && <p>This estimate assumes {hasShock ? 'steady returns after the first retirement year' : 'steady growth'} and may leave little or no cushion.</p>}
    {summary.calculationValid===false && <p className="text-warning-ink">Check this detail before relying on the estimate. {summary.modelNotices?.[0]}</p>}
    {summary.fullRetirementYear && <p>{summary.fullWithdrawalRate==null ? `Your plan shows no portfolio value at the start of ${yearLabel(summary.fullRetirementYear,rows)}, your first full year of retirement.` : `In ${yearLabel(summary.fullRetirementYear,rows)}, your first full year of retirement, you’d withdraw ${percent(summary.fullWithdrawalRate)} of your starting portfolio.`}</p>}
  </section>;
}

// Replaces results that hold no information because runs were rejected.
export function RiskBlocked({blockers, partial = false, onSetting, onReview}) {
  return <div role="status" className="notice" data-level="warning">
    <h3 className="text-base font-bold">{partial ? 'Some market tests could not be completed' : 'We can’t test this plan yet'}</h3>
    {blockers.length ? <>
      <p className="mt-1">{blockers.length === 1 ? 'One setting needs' : `${blockers.length} settings need`} your attention first. We need a complete result to tell how your plan holds up.</p>
      <ul className="mt-3 space-y-3">{blockers.map(item => <li key={item.owner+item.fields[0]}>
        <p>{item.message}</p>
            <button type="button" className="text-action" onClick={() => onSetting(item)}>
          {item.fields[0] === 'workingBudgetVersion' ? 'Review working budget update' : 'Review “'+fieldLabel(item.fields[0])+'”'}
        </button>
      </li>)}</ul>
      <p className="mt-2">Then come back here and run the test again.</p>
    </> : <>
      <p className="mt-1">We couldn’t finish calculating taxes in any of these market tests. We need a complete result to tell how your plan holds up.</p>
          <button type="button" className="text-action" onClick={onReview}>Open Things to check</button>
    </>}
  </div>;
}

const share = b => rateLabel(b).replace(/\.0(?=%)/g, '');

// One answer first. The other spending choice and the fixes support it.
export function RiskSummary({result, flexible, age, stale, onGuardrails}) {
  const rate = result.successRate;
  const known = Number.isFinite(rate);
  const tone = !known ? 'text-warning-ink' : rate >= .85 ? 'text-positive' : rate >= .75 ? 'text-warning-ink' : 'text-negative-ink';
  const chosen = flexible ? result.flexible : result.fixed;
  if (stale) return <div className="risk-summary" aria-live="polite">Run the market test again to compare spending rules for this plan.</div>;
  return <div className="risk-summary" aria-live="polite">
    <p className={`font-bold ${tone}`}>Your plan covered your bills through age {age} in {known ? `${Math.round(rate*result.numSims)} of ${result.numSims}` : share(chosen) + ' of'} tests{known && ` (${share(chosen)})`} {flexible?'with cuts allowed':'without cuts'}</p>
    <SpendingCutResults count={result.numSims} fixed={result.fixed} flexible={result.flexible} selected={flexible}
      cuts={{cutCount:result.cutCount,avgCutYears:result.avgCutYears,avgCutDollars:result.avgCutDollars,invalidRunCount:result.flexibleInvalidRunCount}}/>
    <button type="button" className="text-action" onClick={()=>onGuardrails()}>Open When to cut spending</button>
    <p className="mt-1 text-xs">{chosen?.sampling ? `With other random markets, the result would usually be ${chosen.sampling.map(percent).join(' to ')}. ` : 'This is a range because some tests could not be finished. '}Your actual experience could be different.</p>
  </div>;
}

export function RiskFixes({fixes, age, stale}) {
  if (stale) return null;
  if (!fixes) return <p role="status" className="mb-5 text-sm">Now testing what would help. This can take about 15 seconds…</p>;
  const [now, ...choices] = fixes;
  if (!choices.length) return null;
  return <section className="mb-5 rounded-lg border border-line-soft p-4 text-sm">
    <h3 className="font-bold">How much would each change help?</h3>
    <p>We ran the same markets again for each change. A “point” is 1 more test out of every 100 where your money lasts to age {age}.</p>
    <ul className="mt-3 space-y-3">{fixes.map(fix => {
      const gain = fix.rate == null || now.rate == null || fix === now ? null : Math.round(fix.rate*100)-Math.round(now.rate*100);
      return <li key={fix.label}>
        <div className="flex flex-wrap justify-between gap-x-4"><strong>{fix.label}</strong>
          <span>{fix.rate == null ? 'We couldn’t finish these tests' : `Lasted to age ${age} in ${Math.round(fix.rate*100)}% of tests`}{gain != null && `, ${gain === 0 ? 'about the same' : `${Math.abs(gain)} ${Math.abs(gain) === 1 ? 'point' : 'points'} ${gain > 0 ? 'better' : 'worse'}`}`}</span></div>
        <div className="mt-1 h-2 rounded-sm bg-line-soft" aria-hidden="true"><div className={`h-2 rounded-sm ${fix === now ? 'bg-ink-muted' : 'bg-primary'}`} style={{width:`${(fix.rate ?? 0)*100}%`}} /></div>
      </li>;
    })}</ul>
    <p className="mt-3">Your plan is unchanged. To make an adjustment, choose Quick edits in the menu.</p>
  </section>;
}

export function RiskRules({inputs,onChange}) {
  const plan = inputs.mode==='couple' ? inputs.couple.shared : inputs;
  const set = changes => onChange(inputs.mode==='couple'
    ? {...inputs,couple:{...inputs.couple,shared:{...plan,...changes}}} : {...inputs,...changes});
  return <details data-settings-title="Possible spending and Social Security cuts" className="text-sm space-y-2">
    <SectionRow title="Possible spending and Social Security cuts" {...cutsSummary(inputs)}/>
    <p className="notice">If your portfolio value drops a lot in one year, the plan can cut your everyday spending the next year. Money you take out counts as part of the drop. Health costs, debt payments and one-time costs are never cut. “Simulate different markets” uses this if “Spend less after a bad year” is selected.</p>
    <div className="grid gap-3 sm:grid-cols-2">
      {[['flexibleTriggerRate','How big a drop starts the cut',.15],['flexibleCutRate','How much to cut spending',.1],['ssReductionRate','Cut to Social Security',0]].map(([key,label,value])=>
        <label key={key}>{label} (%)<input className="block w-full" type="number" min="0" max="100" step="any" value={+((plan[key]??value)*100).toFixed(6)}
          onChange={e=>set({[key]:Number(e.target.value)/100})}/></label>)}
      <label>Year the Social Security cut starts {ageLabel(plan.ssReductionYear,inputs)}<input type="number" className="block w-full" placeholder="No cut" value={plan.ssReductionYear??''} onChange={e=>set({ssReductionYear:e.target.value?Number(e.target.value):null})}/></label>
    </div>
    {plan.ssReductionRate>0 && !plan.ssReductionYear && <p role="alert" className="notice">Enter the year the cut starts, or it won’t be used.</p>}
    <p className="notice">What if your Social Security benefit were smaller than expected? Enter the percentage you’d like to test, or leave it at 0 for full benefits.</p>
  </details>;
}

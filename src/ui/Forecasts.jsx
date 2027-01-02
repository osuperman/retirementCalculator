import { yearLabel } from './yearLabels.js';
import { useId, useMemo, useRef } from 'react';
import { fmtMoney, fmtMoneyFull, getDisplayInputs } from '../finance/engine.js';
import { retirementSummary } from './sectionSummaries.js';
import { ProjectionBlocker, ProjectionNotices } from './ProjectionNotices.jsx';
import { Fold } from './SectionRow.jsx';
import { useSpendingSearch } from './useSpendingSearch.js';
import { applyForecast, defaultProfiles, forecastEdits, forecastRates as rates, forecastNames, forecastOutcome, salePreview } from './forecasts.js';
import './Forecasts.css';

const keys = Object.keys(forecastNames);
const editorFields = [...rates,['homeValue','Home value today',0]];
const money = n => Number.isFinite(n) ? fmtMoneyFull(n) : 'Unavailable';
const pct = n => n == null ? '' : Number((100 * n).toFixed(8));
const shortfall = result => result.issue ? 'Unavailable' : result.gap != null ? 'Shortfall in ' + result.through
  : result.missingBudget ? 'Check everyday costs' : 'Covered through ' + result.through;

export function ForecastSelector({id, value, onChange}) {
  return <select id={id} aria-label="Economic forecast" className="forecast-select" value={value}
    onChange={event => onChange(event.target.value)}>
    {keys.map(key => <option key={key} value={key}>{forecastNames[key]}</option>)}
  </select>;
}

function useForecastRow(inputs, key, overrides, expected) {
  return useMemo(() => {
    const plan = applyForecast(inputs, key, {[key]:overrides});
    return {key, plan, profile:{...defaultProfiles(inputs)[key], ...overrides},
      result:plan === inputs && expected ? expected : forecastOutcome(plan)};
  }, [inputs, key, overrides, expected]);
}

// Keep unchanged plan references stable. Editing one column must not restart
// independent spending searches on the other three.
function useStandardForecasts(inputs, custom) {
  const expected = useForecastRow(inputs, 'expected');
  const conservative = useForecastRow(inputs, 'conservative', custom?.conservative, expected.result);
  const optimistic = useForecastRow(inputs, 'optimistic', custom?.optimistic, expected.result);
  return [conservative, expected, optimistic];
}

export function ForecastStrip({inputs, custom, real, onOpen, value}) {
  const rows = useStandardForecasts(inputs, custom);
  // Map only the displayed outcomes to lengths. Keep zero in the shared domain.
  const amounts = rows.map(({result}) => result.issue ? null : real ? result.realEnding : result.ending);
  const available = amounts.filter(Number.isFinite);
  const min = Math.min(0, ...available);
  const span = Math.max(0, ...available) - min || 1;
  const through = rows[0].result.through;
  const allCovered = available.length === rows.length && rows.every(({result}) =>
    !result.missingBudget && result.gap == null && result.through === through);
  return <section className="forecast-strip print:hidden" aria-label="Three economic forecasts">
    <div className="forecast-heading">
      <h3>Ending portfolio value under different assumptions</h3>
      <button className="text-action" onClick={onOpen}>Compare forecasts</button>
    </div>
    <p>Projected returns, {real ? 'today’s dollars' : 'future dollars'}.
      {allCovered && ` All three forecasts cover your expenses through ${through}.`}
      {inputs.mode === 'couple' && ' Ages are shown for the primary person first, then the spouse.'}</p>
    <div className={allCovered ? 'forecast-cases' : 'forecast-cases forecast-mixed'}>
      {rows.map(({key, result},i) => <div key={key} aria-current={value === key || undefined}>
        <span>{forecastNames[key]}</span>
        <strong>{Number.isFinite(amounts[i]) ? fmtMoney(amounts[i]) : '—'}</strong>
        <span className="forecast-track" aria-hidden="true">
          {min < 0 && <span className="forecast-zero" style={{left:-100*min/span+'%'}}/>}
          {Number.isFinite(amounts[i]) && amounts[i] !== 0 && <i style={{
            left:100*(Math.min(0,amounts[i])-min)/span+'%',
            width:100*Math.abs(amounts[i])/span+'%',
          }}/>}
        </span>
        {!allCovered && <span className="forecast-status">{Number.isFinite(amounts[i]) ? shortfall(result) : 'Unavailable'}</span>}
      </div>)}
    </div>
  </section>;
}

function Spending({row, original, baseline}) {
  const search = useSpendingSearch(row.plan, !row.result.issue && !row.result.missingBudget && row.plan !== original);
  const result = row.plan === original ? baseline : search;
  if (row.result.issue) return '—';
  if (!result) return 'Checking…';
  if (result.error || result.status === 'missing') return 'Unavailable';
  if (result.amount == null) return result.zeroFailed ? 'Gap even at $0' : 'Unresolved';
  return money(result.amount) + (result.status === 'capped' ? '+' : result.unresolved ? ' (partial)' : '');
}

function ForecastImpact({expected,preview,real,dirty}) {
  const {result:base,profile}=expected;
  const {result:trial}=preview;
  const ending=r=>real?r.realEnding:r.ending;
  const delta=Math.round(ending(trial))-Math.round(ending(base));
  const diffs=rates.filter(([key])=>profile[key]!==preview.profile[key]);
  const show=n=>n==null?'linked to inflation':pct(n)+'%';
  return <div className="forecast-impact" role="status">
    <strong>{dirty?'Your edited rates':'Your '+forecastNames[preview.key].toLowerCase()+' forecast'} compared with Expected</strong>
    {trial.issue || base.issue ? <p>{trial.issue || base.issue}</p> : <>
      <div className="forecast-impact-data">
        <div>Expenses covered?<b>{shortfall(base)} → {shortfall(trial)}</b></div>
        <div>Ending portfolio value<b>{money(ending(base))} → {money(ending(trial))}</b></div>
        <div>Difference in {real?'today’s':'future'} dollars<b>{!Number.isFinite(delta)?'Unavailable':delta===0?'No change':money(Math.abs(delta))+(delta>0?' more':' less')}</b></div>
      </div>
      {base.gap!=null && trial.gap!=null && <p>Both forecasts show a shortfall. Compare the first year your income and portfolio fall short as well as the ending portfolio value.</p>}
    </>}
    {diffs.length>0 && <div className="forecast-differences">
      {diffs.map(([key,label])=><span key={key}>{label} <b>{show(profile[key])} → {show(preview.profile[key])}</b></span>)}
    </div>}
  </div>;
}

export function PlanCopyDetails({request}) {
  const {source,copyFrom,forecastName,edited,ratesPending,budgetPending}=request;
  const plan = getDisplayInputs(source);
  const budget = retirementSummary(plan);
  const profile = defaultProfiles(source).expected;
  const recorded=copyFrom==='saved' || copyFrom==='history';
  const showRates=!!forecastName || budgetPending || copyFrom!=='current';
  const figures=<dl>
    <div><dt>Everyday costs{plan.lifestyleBudget?.enabled?' at the start of retirement':''}, today’s dollars</dt>
      <dd>{budget.value}</dd></div>
    {rates.slice(0,6).map(([field,title])=><div key={field}>
      <dt>{title}</dt><dd>{profile[field] == null ? 'Uses inflation' : pct(profile[field])+'%'}</dd>
    </div>)}
    {plan.saleYear>0 && <div><dt>Home sale deposit, future dollars</dt><dd>{money(plan.netProceeds)}</dd></div>}
  </dl>;
  return <div className="forecast-copy">
    {recorded ? <p>This copy uses the {copyFrom==='history'?'snapshot’s recorded':'saved plan’s'} figures. Current edits and previews are excluded.</p> : <>
        {copyFrom==='eventWithoutDraft' && <p>This copy includes the event preview. Your property draft stays in Spending and is excluded from the copy.</p>}
        {copyFrom==='budget' && <p>{budgetPending ? 'This copy includes your unapplied budget entries from Spending.' : 'This copy includes the budget shown in Spending.'}</p>}
      {forecastName && <p><strong>{forecastName} forecast</strong>. {edited ? 'This copy includes your edited rates.'
        : ratesPending ? 'Your unapplied rates are excluded. To include them, cancel and choose Apply rates in Compare forecasts first.'
        : 'This copy uses the rates in the preview.'}</p>}
      {budgetPending && copyFrom!=='budget' && <p>Saving now leaves out your budget draft. To include it, cancel, choose Apply budget in Spending, then save again.</p>}
    </>}
    {showRates ? figures : <Fold title="Review budget and rates" value={budget.value} amount={budget.amount}
      detail={'Everyday costs in today’s dollars. Investments in retirement '+pct(profile.postReturn)+'%, inflation '+pct(profile.inflation)+'%'}>{figures}</Fold>}
  </div>;
}

function RateEditor({inputs, row, custom, onCustom, onSave,expected,real,draft,setDraft}) {
  const errorId = useId();
  const {key, profile} = row;
  const dirty = Object.keys(draft).length > 0;
  const overrides = custom?.[key] ?? {};
  const editedProfiles = forecastEdits(custom,key,draft);
  const valid = !!editedProfiles;
  const errors = valid ? [] : editorFields.filter(([field]) =>
    Object.hasOwn(draft,field) && !forecastEdits(custom,key,{[field]:draft[field]}));
  const preview=dirty && valid ? {key,profile:{...profile,...editedProfiles[key]},
    result:forecastOutcome(applyForecast(inputs,key,editedProfiles))} : row;
  const sale = salePreview(inputs, preview.profile);
  function submit(event) {
    event.preventDefault();
    if (!valid) return;
    onCustom(editedProfiles);
    setDraft({});
  }
  function reset() {
    const next = {...custom};
    delete next[key];
    setDraft({});
    onCustom(Object.keys(next).length ? next : null);
  }
  function input(field, title, min = -100) {
    const home = field === 'homeValue';
    const linked = field === 'healthInflation' || field === 'ssCola';
    const value = Object.hasOwn(draft,field) ? draft[field] ?? '' : (home ? profile[field] || '' : pct(profile[field]));
    const invalid = errors.some(([key])=>field===key);
    return <label key={field}>
      {title}
      <span><input type="number" name={field} aria-label={title} step="any" min={min} max={home ? 1e12 : 100}
        required={!linked && !home} value={value} placeholder={linked ? 'Use inflation' : ''}
        aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId+field : undefined}
        onChange={event => setDraft({...draft, [field]:event.target.validity.badInput ? null : event.target.value})} />{home ? '$' : '%'}</span>
    </label>;
  }
  return <form className="forecast-editor" onSubmit={submit}>
    <h3>{forecastNames[key]} assumptions</h3>
    <p>Enter each rate as an annual percentage. Leave healthcare inflation or the cost-of-living adjustment (COLA) blank to follow general inflation. The COLA can’t fall below zero.</p>
    <div className="forecast-fields">
      {editorFields.map(args => input(...args))}
    </div>
    {valid ? <ForecastImpact expected={expected} preview={preview} real={real} dirty={dirty}/> :
      <div className="notice" data-level="warning" role="status">
        Finish entering a valid rate or home value before saving a copy.
        {errors.map(([field,title,min=-100])=><div key={field}>
          <button type="button" className="text-action" aria-describedby={errorId+field}
            onClick={event=>event.currentTarget.form.elements.namedItem(field).focus()}>{title}</button>{' '}
          <span id={errorId+field}>{field==='homeValue' ? 'Enter $0 to $1 trillion, or leave it blank.' :
            <>Enter {String(min).replace('-','−')}% to 100%{field==='ssCola' || field==='healthInflation' ? ', or leave it blank to use inflation.' : '.'}</>}</span>
        </div>)}
      </div>}
    <p>{sale.eligible ? <>
      Home sale, {yearLabel(sale.year,inputs)}. Enter a home value only if your net proceeds exclude future appreciation.
      We add the change in home value to the proceeds you entered, keeping sale costs fixed.
      {' '}Current estimate <strong>{money(sale.proceeds)}</strong> from {money(sale.original)} before appreciation.
      {sale.original + sale.change < 0 && ' If the sale would leave you with less than $0, the plan uses $0 in proceeds.'}
    </> : 'Home appreciation only affects proceeds when you enter a home value and schedule a sale after the first year within this plan.'}</p>
    <div className="forecast-actions">
      <button className="primary-action" disabled={!dirty || !valid}>Apply rates</button>
      <button className="text-action" type="button" disabled={!dirty && !Object.keys(overrides).length} onClick={reset}>Reset {forecastNames[key].toLowerCase()} rates</button>
      <button type="button" className="text-action" disabled={!valid || !!preview.result.issue}
        onClick={onSave}>Save forecast as a new plan</button>
      {dirty && valid && <span role="status">Saving here includes your edited rates and keeps your current plan open. Choose Apply rates to use them in other previews.</span>}
    </div>
  </form>;
}

export function Forecasts({inputs, real, value, onChange, custom, onCustom, onSave, draft, setDraft, onSetting, onGo}) {
  const view=useRef(null);
  const standard = useStandardForecasts(inputs, custom);
  const original = standard.find(row => row.key === 'expected');
  const customRow = useForecastRow(inputs, 'custom', custom?.custom, original.result);
  const rows = [...standard, customRow];
  const selected = rows.find(row => row.key === value);
  const baseline = useSpendingSearch(inputs, !original.result.issue && !original.result.missingBudget);
  const issues = [...new Set(rows.map(row => row.result.issue).filter(Boolean))];
  const notices = [...new Set(rows.flatMap(row=>row.result.notices ?? []))];
  return <div className="forecast-view" ref={view}>
    <h3>How far could your portfolio go?</h3>
    <p>“Expected” uses your current plan’s rates. Other forecasts are previews. To keep different rates and sale proceeds, save a copy before switching plans or reloading. Changes to other settings, such as your retirement date, still edit your current plan.</p>
    <div className="forecast-grid" role="radiogroup" aria-label="Active forecast">
      <div className="forecast-row forecast-column-headings" aria-hidden="true">
        <span>Forecast</span><span>Would expenses be covered?</span><span>Ending portfolio value</span><span>Annual spending limit</span>
      </div>
      {rows.map(row => <label key={row.key} className={'forecast-row' + (value === row.key ? ' forecast-chosen' : '')}>
        <span><input type="radio" name="forecast" aria-label={forecastNames[row.key]} value={row.key}
          checked={value === row.key} onChange={() => onChange(row.key)} />{forecastNames[row.key]}</span>
        <span>{shortfall(row.result)}</span>
        <span><small>Ending portfolio value</small>{row.result.issue ? '—' : money(real ? row.result.realEnding : row.result.ending)}</span>
        <span><small>Annual spending limit</small><Spending row={row} original={inputs} baseline={baseline}/></span>
      </label>)}
    </div>
    <p>Ending portfolio value in {real ? 'today’s dollars using each forecast’s inflation rate' : 'future dollars'}.
      {inputs.mode === 'couple' && ' Ages are shown for the primary person first, then the spouse.'} Spending is always in today’s dollars before healthcare. The search uses $500 steps up to $250,000. A plus sign marks the search limit. If you see “partial,” we left out amounts we couldn’t calculate.</p>
    {rows.some(row => row.result.missingBudget) && <p className="notice" data-level="warning">To see a spending limit, enter everyday costs that apply during retirement or confirm $0.{' '}
      <button type="button" className="text-action" onClick={()=>onGo({tab:'lifestyle'})}>Review everyday costs</button></p>}
    {original.result.blockers?.length ? <ProjectionBlocker {...{inputs,onSetting,onGo}}
      results={{summary:{modelNotices:original.result.notices,blockers:original.result.blockers}}}>Complete your plan before comparing forecasts.</ProjectionBlocker> : <>
      {issues.map(issue => <p key={issue} className="notice" data-level="warning" role="alert">{issue}</p>)}
      <ProjectionNotices {...{inputs,notices,onSetting,onGo}} currentNotices={original.result.notices}/>
    </>}
    <Fold title="How the starting rates differ" value="1 or 2 points either way">
      <p>Conservative lowers both investment returns by two percentage points and cash interest and COLA by one. It raises inflation and healthcare growth by one point. Optimistic reverses those changes. Rates stay within the planner’s allowed ranges. Custom starts with your own rates.</p>
      <p>You can see how much changing the rates affects your plan. Any market drop or benefit cuts you set still apply. Try the market tests to see what happens when returns vary each year.</p>
    </Fold>
    {value === 'expected' ? <section className="forecast-editor">
      <div className="forecast-edit-links">
        <h3>Expected assumptions</h3>
        <button type="button" className="text-action" onClick={()=>onSetting({owner:inputs.mode==='couple'?'shared':'individual',fields:['preReturn']})}>Edit current rates</button>
        <button type="button" className="text-action" onClick={()=>onSetting({owner:inputs.mode==='couple'?'shared':'individual',fields:['healthInflation']})}>Edit healthcare inflation</button>
        <button type="button" className="text-action" onClick={()=>{
          onChange('custom');
          requestAnimationFrame(()=>view.current?.querySelector('.forecast-editor input')?.focus());
        }}>Try another forecast</button>
      </div>
      <p>Growth and inflation come from your current plan. Other forecasts let you preview different rates.</p>
      <dl className="forecast-fields">{rates.slice(0,6).map(([field, title]) =>
        <div key={field}><dt>{title}</dt><dd>{selected.profile[field] == null ? 'Uses inflation' : pct(selected.profile[field])+'%'}</dd></div>)}</dl>
    </section> : <RateEditor key={value} inputs={inputs} row={selected} custom={custom} onCustom={onCustom} onSave={onSave} expected={original} real={real} draft={draft} setDraft={setDraft}/>}
  </div>;
}

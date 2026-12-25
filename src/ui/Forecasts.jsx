import { useMemo, useState } from 'react';
import { fmtMoney, fmtMoneyFull } from '../finance/engine.js';
import { useSpendingSearch } from './useSpendingSearch.js';
import { applyForecast, defaultProfiles, forecastNames, forecastOutcome, salePreview } from './forecasts.js';
import './Forecasts.css';

const keys = Object.keys(forecastNames);
const rates = [
  ['preReturn', 'Investments before retirement'],
  ['postReturn', 'Investments in retirement'],
  ['cashReturn', 'Cash interest'],
  ['inflation', 'General inflation', -99.99],
  ['healthInflation', 'Healthcare inflation', 0],
  ['ssCola', 'Social Security COLA', 0],
  ['homeAppreciation', 'Home appreciation'],
];
const money = n => Number.isFinite(n) ? fmtMoneyFull(n) : 'Unavailable';
const pct = n => n == null ? '' : Number((100 * n).toFixed(8));
const shortfall = result => result.issue ? 'Unavailable' : result.gap == null
  ? 'Funded through ' + result.age : 'Short at ' + result.gap;

export function ForecastSelector({value, onChange}) {
  return <select aria-label="Economic forecast" className="forecast-select" value={value}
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
  return <section className="forecast-strip print:hidden" aria-label="Three economic forecasts">
    <div className="forecast-heading">
      <h3>Ending savings under different assumptions</h3>
      <button className="metric-jump" onClick={onOpen}>Compare forecasts →</button>
    </div>
    <div className="forecast-cases">
      {rows.map(({key, result}) => <div key={key} aria-current={value === key || undefined}>
        <span>{forecastNames[key]}</span>
        <strong>{result.issue ? '—' : fmtMoney(real ? result.realEnding : result.ending)}</strong>
        <span>{shortfall(result)}</span>
      </div>)}
    </div>
    <p>Projected returns · {real ? 'Today’s dollars' : 'Future dollars'}{inputs.mode === 'couple' && ' · Primary person’s ages'}</p>
  </section>;
}

function Spending({row, original, baseline}) {
  const search = useSpendingSearch(row.plan, !row.result.issue && row.plan !== original);
  const result = row.plan === original ? baseline : search;
  if (row.result.issue) return '—';
  if (!result) return 'Checking…';
  if (result.error || result.status === 'missing') return 'Unavailable';
  if (result.amount == null) return result.zeroFailed ? 'Gap even at $0' : 'Unresolved';
  return money(result.amount) + (result.status === 'capped' ? '+' : result.unresolved ? ' (partial)' : '');
}

function RateEditor({inputs, row, custom, onCustom, onSave}) {
  const {key, profile} = row;
  const [draft, setDraft] = useState({});
  const sale = salePreview(inputs, profile);
  const dirty = Object.keys(draft).length > 0;
  const overrides = custom?.[key] ?? {};
  function submit(event) {
    event.preventDefault();
    const edits = {...overrides};
    for (const [field, value] of Object.entries(draft)) {
      edits[field] = value === '' ? null : Number(value) / (field === 'homeValue' ? 1 : 100);
    }
    onCustom({...custom, [key]:edits});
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
    const value = draft[field] ?? (home ? profile[field] : pct(profile[field]));
    return <label key={field}>
      {title}
      <span><input type="number" aria-label={title} step="any" min={min} max={home ? 1e12 : 100}
        required={!linked} value={value} placeholder={linked ? 'Use inflation' : ''}
        onChange={event => setDraft({...draft, [field]:event.target.value})} />{home ? '$' : '%'}</span>
    </label>;
  }
  return <form className="forecast-editor" onSubmit={submit}>
    <h3>{forecastNames[key]} assumptions</h3>
    <p>Enter each rate as an annual percentage. Leave healthcare inflation or the cost-of-living adjustment (COLA) blank to follow general inflation. The COLA can’t fall below zero.</p>
    <div className="forecast-fields">
      {rates.map(args => input(...args))}
      {input('homeValue', 'Home value today', 0)}
    </div>
    <p>{sale.eligible ? <>
      For the {sale.year} sale, enter a home value only if your net proceeds exclude future appreciation.
      We add the change in home value to the proceeds you entered, keeping sale costs fixed.
      {' '}Current estimate <strong>{money(sale.proceeds)}</strong> from {money(sale.original)} before appreciation.
      {sale.original + sale.change < 0 && ' If the sale would leave you with less than $0, the plan uses $0 in proceeds.'}
    </> : 'Home appreciation only affects proceeds when you enter a home value and schedule a sale after the first year within this plan.'}</p>
    <div className="forecast-actions">
      <button className="primary-action" disabled={!dirty}>Apply rates</button>
      <button className="metric-jump" type="button" disabled={!dirty && !Object.keys(overrides).length} onClick={reset}>Reset {forecastNames[key].toLowerCase()} rates</button>
      <button type="button" className="metric-jump" disabled={dirty || !!row.result.issue}
        onClick={() => onSave(row.plan, forecastNames[key] + ' forecast')}>Save forecast as a new plan →</button>
      {dirty && <span role="status">Apply your changes before you switch forecasts or save a copy.</span>}
    </div>
  </form>;
}

export function Forecasts({inputs, real, value, onChange, custom, onCustom, onSave}) {
  const standard = useStandardForecasts(inputs, custom);
  const original = standard.find(row => row.key === 'expected');
  const customRow = useForecastRow(inputs, 'custom', custom?.custom, original.result);
  const rows = [...standard, customRow];
  const selected = rows.find(row => row.key === value);
  const baseline = useSpendingSearch(inputs, !original.result.issue);
  const issues = [...new Set(rows.map(row => row.result.issue).filter(Boolean))];
  return <div className="forecast-view">
    <h3>How far could your savings go?</h3>
    <p>“Expected” uses your current plan’s rates. Other forecasts are previews. To keep different rates and sale proceeds, save a copy before switching plans or reloading.</p>
    <div className="forecast-grid" role="radiogroup" aria-label="Active forecast">
      <div className="forecast-row forecast-column-headings" aria-hidden="true">
        <span>Forecast</span><span>When bills go unpaid</span><span>Ending savings</span><span>Annual spending limit</span>
      </div>
      {rows.map(row => <label key={row.key} className={'forecast-row' + (value === row.key ? ' forecast-chosen' : '')}>
        <span><input type="radio" name="forecast" aria-label={forecastNames[row.key]} value={row.key}
          checked={value === row.key} onChange={() => onChange(row.key)} />{forecastNames[row.key]}</span>
        <span>{shortfall(row.result)}</span>
        <span><small>Ending savings</small>{row.result.issue ? '—' : money(real ? row.result.realEnding : row.result.ending)}</span>
        <span><small>Annual spending limit</small><Spending row={row} original={inputs} baseline={baseline}/></span>
      </label>)}
    </div>
    <p>Ending savings in {real ? 'today’s dollars using each forecast’s inflation rate' : 'future dollars'}.
      {inputs.mode === 'couple' && ' Ages refer to the primary person.'} Spending is always in today’s dollars before healthcare. The search uses $500 steps up to $250,000. A plus sign marks the search limit. If you see “partial,” we left out amounts we couldn’t calculate.</p>
    {issues.map(issue => <p key={issue} className="forecast-warning" role="alert">{issue}</p>)}
    {rows.some(row => row.result.provisional) && <p className="forecast-warning">Estimates use assumptions flagged in your financial notes.</p>}
    <details>
      <summary>How the starting rates differ</summary>
      <p>Conservative lowers both investment returns by two percentage points and cash interest and COLA by one. It raises inflation and healthcare growth by one point. Optimistic reverses those changes. Rates stay within the planner’s allowed ranges. Custom starts with your own rates.</p>
      <p>You can see how much changing the rates affects your plan. Any market drop or benefit cuts you set still apply. Try the market tests to see what happens when returns vary each year.</p>
    </details>
    {value === 'expected' ? <section className="forecast-editor">
      <h3>Expected assumptions</h3>
      <p>Select a different forecast above to test new rates without replacing these assumptions.</p>
      <dl className="forecast-fields">{rates.slice(0,6).map(([field, title]) =>
        <div key={field}><dt>{title}</dt><dd>{selected.profile[field] == null ? 'Uses inflation' : pct(selected.profile[field])+'%'}</dd></div>)}</dl>
    </section> : <RateEditor key={value} inputs={inputs} row={selected} custom={custom} onCustom={onCustom} onSave={onSave}/>}
  </div>;
}

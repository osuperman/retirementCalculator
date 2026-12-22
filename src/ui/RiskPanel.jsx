import {rateLabel} from './useSpendingSearch.js';
import {RiskBlocked} from './AuditSummary.jsx';
import React, { useEffect, useRef, useState } from 'react';

const assumptions = [
  ['stockWeight', 'Stocks (%)', 60, 0, 100],
  ['stockMean', 'Stock return (%)', 8, -100, 100],
  ['stockVol', 'Stock volatility (%)', 18, 0, 100],
  ['bondMean', 'Bond return (%)', 4, -100, 100],
  ['bondVol', 'Bond volatility (%)', 7, 0, 100],
  ['correlation', 'Stock / bond correlation (%)', 15, -100, 100],
  ['cashVol', 'Cash volatility (%)', 1, 0, 100],
  ['inflationVol', 'Inflation volatility (%)', 1.5, 0, 100],
  ['essential', 'Essential share of base expenses (%)', 80, 0, 100],
  ['legacy', 'Legacy target ($ today)', 0, 0, 1e12],
  ['extraYears', 'Maximum extra years', 0, 0, 15],
  ['seed', 'Random seed', 42, 0, 4294967295],
];

const dollars = value => value.toLocaleString('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0});


function Comparison({rows}) {
  return <div style={{overflowX:'auto'}}>
    <table className="w-full text-right text-sm">
      <thead><tr>{['Scenario', 'Funded', 'Funded + legacy', 'Median end ($ today)', 'Mean gap if failed ($ future)', 'Median first gap age', 'Mean years short if failed', 'Unresolved'].map(title =>
        <th key={title} className="p-2">{title}</th>)}</tr></thead>
      <tbody>{rows.map(row => <tr key={row.label} className="border-t">
        <th className="p-2 text-left">{row.label}</th>
        {[rateLabel(row.bounds),rateLabel(row.legacyBounds),row.realMedianEnd==null?'—':dollars(row.realMedianEnd),
          row.invalidRunCount?'—':dollars(row.avgFailureGap),row.medianFirstGap??'—',
          row.invalidRunCount?'—':row.avgFailureYears.toFixed(1),row.invalidRunCount]
          .map((value,index) => <td key={index} className="p-2">{value}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

export default function RiskPanel({inputs, onSetting, onReview}) {
  const worker = useRef(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const scenario = JSON.stringify(inputs);
  useEffect(() => {
    setResult(null);
    setBusy(false);
    return () => worker.current?.terminate();
  }, [scenario]);
  const empty = result?.rows?.every(row => row.invalidRunCount === row.numSims);
  function run(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const settings = { count:Number(data.get('count')), assets:true, stresses:data.has('stresses'), constantInflation:data.has('constantInflation'), fatTails:data.has('tails') };
    for (const [key, label] of assumptions) {
      settings[key] = Number(data.get(key)) / (label.includes('(%)') ? 100 : 1);
    }
    setBusy(true);
    setResult(null);
    const task = new Worker(new URL('../finance/riskWorker.js', import.meta.url), {type:'module'});
    worker.current = task;
    task.onmessage = ({data}) => {
      setResult(data);
      setBusy(false);
      task.terminate();
    };
    task.onerror = () => {
      setBusy(false);
      setResult({error:'Risk calculation failed. Check inputs and retry.'});
      task.terminate();
    };
    task.postMessage({inputs, settings});
  }
  return <section className="space-y-3 text-sm">
    <h3 className="font-semibold">Advanced risk comparison</h3>
    <p>These runs use separate stock and bond assumptions throughout working years and retirement. Invested assets rebalance annually. Cash and inflation fluctuate around your plan rates. Returns are annual arithmetic means. Tax brackets beyond the known tables use each simulated inflation path. Inflation shocks have a −0.25 correlation with bond shocks. Cash shocks follow inflation with a 0.5 correlation.</p>
    <form onSubmit={run} onChange={() => setResult(null)}>
      <fieldset disabled={busy} className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {assumptions.map(([key,label,value,min,max]) => <label key={key}>{label}
          <input className="block w-full rounded border p-2" name={key} type="number" required min={min} max={max}
            step={label.includes('(%)') ? 'any' : 1} defaultValue={value} />
        </label>)}
        <label>Runs per budget<select name="count" className="block w-full rounded border p-2">
          {[500,1000,5000,10000].map(n => <option key={n}>{n}</option>)}
        </select></label>
        <label><input type="checkbox" name="tails" defaultChecked /> Heavy-tailed returns (Student t, 5 df)</label>
        <label><input type="checkbox" name="stresses" /> Include stress tests</label>
        <label><input type="checkbox" name="constantInflation" /> Use plan inflation in historical windows</label>
      </fieldset>
      <p className="my-3">Extra years are drawn uniformly from zero to the maximum and extend the household horizon. Each budget uses the same paths. Flexible spending can reduce lifestyle costs. Stress tests vary one assumption at a time against the fixed budget. The care test replaces the entered care schedule. Investment fees are additional. A benefit cut is hypothetical.</p>
      {busy ? <button type="button" onClick={() => {worker.current.terminate(); setBusy(false);}}>Cancel comparison</button>
        : <button className="rounded bg-slate-800 px-4 py-2 text-white" type="submit">Compare risks</button>}
    </form>
    {busy && <p role="status">Running scenarios…</p>}
    {result?.error && <p role="alert">{result.error}</p>}
    {empty && <RiskBlocked blockers={result.rows[0].blockers} onSetting={onSetting} onReview={onReview}/>}
    {result?.rows && !empty && <>
      <Comparison rows={result.rows}/>
      <p>Funding ranges include unresolved runs. Median balances use the end of each simulated path. First gap ages are among failed paths. Legacy requires full funding and the selected goal.</p>
      <h4 className="font-semibold">Historical retirement starts</h4>
      <p>Each fixed budget uses up to three years of stock, Treasury and bill returns at retirement, then resumes plan assumptions. {result.constantInflation ? 'Inflation stays at the plan rate.' : 'Historical returns use matching December-to-December inflation.'} <a className="underline" href="https://fred.stlouisfed.org/series/CPIAUCNS">BLS CPI-U via FRED</a>. Each row shows one outcome. <a className="underline" href="https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html">NYU Stern data</a></p>
      <Comparison rows={result.stress}/>
      <details>
        <summary className="cursor-pointer font-semibold">Full historical windows · {result.duration} retirement years</summary>
        <p>Every complete overlapping period from 1928 through 2025 uses historical market returns throughout retirement, fixed spending rules and {result.constantInflation?'plan inflation':'historical inflation'}.</p>
        {result.rolling.length ? <>
          <p>{result.rolling.filter(row => row.successRate === 1).length} funded periods out of {result.rolling.length}. {result.rolling.filter(row => row.invalidRunCount).length} periods need review.</p>
          <Comparison rows={result.rolling}/>
        </> : <p>No complete window is available for this horizon.</p>}
      </details>
    </>}
  </section>;
}

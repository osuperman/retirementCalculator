import {rateLabel} from './useSpendingSearch.js';
import {RiskBlocked} from './AuditSummary.jsx';
import React, { useEffect, useRef, useState } from 'react';

// Percent fields are recognised by the "(%)" in their label.
const main = [
  ['essential', 'How much of your spending is essential (%)', 80, 0, 100],
  ['legacy', 'Money you want to leave behind ($)', 0, 0, 1e12],
  ['extraYears', 'Extra years you might live past your plan', 0, 0, 15],
];
const market = [
  ['stockWeight', 'Share of savings in stocks (%)', 60, 0, 100],
  ['stockMean', 'Average stock growth per year (%)', 8, -100, 100],
  ['stockVol', 'How much stock growth swings (%)', 18, 0, 100],
  ['bondMean', 'Average bond growth per year (%)', 4, -100, 100],
  ['bondVol', 'How much bond growth swings (%)', 7, 0, 100],
  ['correlation', 'How closely stocks and bonds move together (%)', 15, -100, 100],
  ['cashVol', 'How much cash interest swings (%)', 1, 0, 100],
  ['inflationVol', 'How much inflation swings (%)', 1.5, 0, 100],
  ['seed', 'Starting number for the random markets', 42, 0, 4294967295],
];
const assumptions = [...main, ...market];

const dollars = value => value.toLocaleString('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0});


// One historical run either lasted or it did not. A percentage would mislead.
const lasted = (row, bounds) => row.numSims !== 1 ? rateLabel(bounds)
  : !bounds || bounds.lower !== bounds.upper ? 'Couldn’t tell' : bounds.lower === 1 ? 'Yes' : 'No';

function Comparison({rows}) {
  return <div style={{overflowX:'auto'}}>
    <table className="w-full text-right text-sm">
      <thead><tr>{['Test', 'Money lasted', 'Lasted and met your leave-behind goal', 'Typical amount left (today’s dollars)', 'Average unpaid bills when it ran short (future dollars)', 'Typical age it first ran short', 'Average years it was short', 'Tests we couldn’t finish'].map(title =>
        <th key={title} className="p-2">{title}</th>)}</tr></thead>
      <tbody>{rows.map(row => <tr key={row.label} className="border-t">
        <th className="p-2 text-left">{row.label}</th>
        {[lasted(row,row.bounds),lasted(row,row.legacyBounds),row.realMedianEnd==null?'—':dollars(row.realMedianEnd),
          row.invalidRunCount?'—':dollars(row.avgFailureGap),row.medianFirstGap??'—',
          row.invalidRunCount?'—':row.avgFailureYears.toFixed(1),row.invalidRunCount]
          .map((value,index) => <td key={index} className="p-2">{value}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

export default function RiskPanel({inputs, age, onSetting, onReview}) {
  const worker = useRef(null);
  const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);
  const [matchPlan, setMatchPlan] = useState(true);
  const scenario = JSON.stringify(inputs);
  const detailed = (inputs.mode === 'couple' ? inputs.couple.shared : inputs).lifestyleBudget?.enabled;
  useEffect(() => {
    setResult(null);
    setBusy(false);
    return () => worker.current?.terminate();
  }, [scenario]);
    const unfinished = result?.rolling?.filter(row => row.invalidRunCount).length;
  const empty = result?.rows?.every(row => row.invalidRunCount === row.numSims);
  function run(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const settings = { count:Number(data.get('count')), assets:true, stresses:data.has('stresses'), constantInflation:data.has('constantInflation'), fatTails:data.has('tails'), matchPlan };
    for (const [key, label] of assumptions) {
      if (detailed && key === 'essential') continue;
      // A greyed-out box is missing from the form data.
      settings[key] = Number(data.get(key) ?? event.currentTarget.elements[key].value) / (label.includes('(%)') ? 100 : 1);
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
      setResult({error:'The test did not finish. Check your numbers and try again.'});
      task.terminate();
    };
    task.postMessage({inputs, settings});
  }
    const fields = list => list.map(([key,label,value,min,max]) => <label key={key}>{label}
    <input className="block w-full rounded border p-2 disabled:bg-slate-100 disabled:text-slate-500" name={key} type="number" required min={min} max={max} disabled={matchPlan && ['stockMean','stockVol','bondMean','bondVol'].includes(key)}
      step={label.includes('(%)') ? 'any' : 1} defaultValue={value} />
  </label>);
  return <section className="risk-analysis space-y-3 rounded-lg border border-slate-200 bg-white p-5 text-sm shadow-sm">
    <details>
    <summary className="cursor-pointer text-base font-bold">More detailed tests (optional)</summary>
    <p className="help-note">This tests stocks, bonds, cash and inflation separately, while you work and after you retire. It also shows how your plan would have done in past markets. It starts from the same growth numbers as the test above. The results will be close but not the same, because inflation and cash interest move here too.</p>
    <form onSubmit={run} onChange={() => setResult(null)}>
      <fieldset disabled={busy} className="space-y-3">
        {detailed && <p>Essentials follow the categories and phases in your retirement budget.</p>}
        <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-3">{fields(detailed ? main.slice(1) : main)}
          <label>Number of tests<select name="count" className="block w-full rounded border p-2">
            {[500,1000,5000,10000].map(n => <option key={n}>{n}</option>)}
          </select></label>
        </div>
        <label className="block"><input type="checkbox" name="stresses" /> Also test bad news, such as higher medical costs, long-term care or a Social Security cut</label>
        <details onInvalidCapture={event => { event.currentTarget.open = true; }}>
          <summary className="cursor-pointer">Change the market numbers</summary>
                    <label className="my-2 block"><input type="checkbox" checked={matchPlan} onChange={event => setMatchPlan(event.target.checked)} /> Use my plan’s growth and market ups and downs (recommended)</label>
          <p className="help-note">{matchPlan ? 'The greyed-out boxes only set how stocks and bonds differ. We move them so your whole mix grows and swings as much as your plan says. Untick the box above to use your own numbers. ' : 'The test now uses the numbers below instead of your plan’s, so its results can be very different from the test above. '}You can leave these alone. A “swing” is how far one year can land from the average. A bigger swing means a bumpier ride.</p>
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-3">{fields(market)}</div>
          <label className="mt-3 block"><input type="checkbox" name="tails" defaultChecked /> Include more very bad and very good years</label>
          <label className="mt-2 block"><input type="checkbox" name="constantInflation" /> In past markets, use your plan’s inflation instead of what really happened</label>
        </details>
      </fieldset>
      <details className="my-3">
        <summary className="cursor-pointer">How these tests work</summary>
        <p>Every spending choice is tested in the same random markets, so the comparison is fair. Your mix of stocks and bonds is reset once a year. Cash interest and inflation move around the numbers in your plan, and tax brackets move with inflation.</p>
        <p>If you enter extra years, each test adds a random number of years up to that limit. Investment fees from your plan are also taken out. The bad-news tests change one thing at a time. The care test replaces any care cost you entered.</p>
        <p>For experts: average growth is the arithmetic mean. “More very bad and very good years” uses a Student t distribution with 5 degrees of freedom. Inflation has a −0.25 correlation with bonds and a 0.5 correlation with cash. The starting number is the random seed. The same number gives the same markets.</p>
      </details>
      {busy ? <button type="button" onClick={() => {worker.current.terminate(); setBusy(false);}}>Cancel</button>
        : <button className="rounded bg-slate-800 px-4 py-2 text-white" type="submit">Run the detailed tests</button>}
    </form>
    {busy && <p role="status">Running the tests…</p>}
    {result?.error && <p role="alert">{result.error}</p>}
    {empty && <RiskBlocked blockers={result.rows[0].blockers} onSetting={onSetting} onReview={onReview}/>}
    {result?.rows && !empty && <>
      <Comparison rows={result.rows}/>
      <p className="help-note">“Money lasted” means every bill was paid to age {age}, or to the later age if you entered extra years. A higher number is better. If it shows a range, some tests could not be finished. “Typical” means half the tests were higher and half were lower. The columns about running short only count the tests where that happened.</p>
      <h4 className="font-semibold">What if you retired into a famous bad market?</h4>
      <p>Each row uses up to three years of real returns from that time, starting when you retire. Then your plan’s own growth numbers take over. {result.constantInflation ? 'Inflation stays at your plan’s number.' : 'Those years also use the real inflation from that time.'} Sources: <a className="underline" href="https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html">NYU Stern returns</a> · <a className="underline" href="https://fred.stlouisfed.org/series/CPIAUCNS">BLS inflation</a></p>
      <Comparison rows={result.stress}/>
      <details>
        <summary className="cursor-pointer font-semibold">Every {result.duration}-year stretch of past markets</summary>
        <p>We replay your whole retirement in every full stretch between 1928 and 2025, with your spending never cut and {result.constantInflation?'your plan’s inflation':'the real inflation from that time'}. The past does not promise the future.</p>
        {result.rolling.length ? <>
          <p><strong>Your money lasted your whole retirement in {result.rolling.filter(row => row.successRate === 1).length} of {result.rolling.length} stretches.</strong>{unfinished > 0 && ` We couldn’t finish ${unfinished}.`}</p>
          <Comparison rows={result.rolling}/>
        </> : <p>Your retirement is longer than the market records we have.</p>}
      </details>
        </>}
    </details>
  </section>;
}

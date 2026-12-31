import {rateLabel} from './useSpendingSearch.js';
import {RiskBlocked} from './AuditSummary.jsx';
import React, { useId, useEffect, useRef, useState } from 'react';
import { HelpField } from './HelpTip.jsx';
import { fieldHelp } from './fieldHelp.js';
import './RiskPanel.css';
import {yearLabel} from './yearLabels.js';

// Percent fields are recognised by the "(%)" in their label.
const main = [
  ['essential', 'How much of your spending is essential (%)', 80, 0, 100],
  ['legacy', 'Money you want to leave behind ($)', '', 0, 1e12],
  ['extraYears', 'Extra years you might live past your plan', 0, 0, 15],
];
const market = [
  ['stockWeight', 'Share of investments in stocks (%)', 60, 0, 100],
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
const marketHelp = {stockVol:fieldHelp.stockVolatility, correlation:fieldHelp.correlation, seed:fieldHelp.seed};

const dollars = value => value.toLocaleString('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0});


// One historical run either lasted or it did not. A percentage would mislead.
const lasted = (row, bounds) => row.numSims !== 1 ? rateLabel(bounds)
  : !bounds || bounds.lower !== bounds.upper ? 'Couldn’t tell' : bounds.lower === 1 ? 'Yes' : 'No';

function SpendingResults({rows}) {
  return <section className="risk-spending-summary" aria-label="Spending tests" role="status">
    <h4>How often did your money last?</h4>
    <p>We tried all three budgets in the same markets. The bars show how often your income and portfolio covered every expense.</p>
    {rows.slice(0,3).map(row=><div key={row.label}>
      <div><strong>{row.label}</strong> <b>{lasted(row,row.bounds)}</b></div>
      <div aria-hidden="true" className="risk-spending-bar">
        <i style={{width:row.bounds.lower*100+'%'}}/>
        <i style={{width:(row.bounds.upper-row.bounds.lower)*100+'%'}}/>
      </div>
      <div>{Math.round(row.bounds.lower*row.numSims)} of {row.numSims.toLocaleString('en-US')} tests covered every expense.
        {row.invalidRunCount>0 && ' We couldn’t finish '+row.invalidRunCount+' tests (striped area).'}</div>
    </div>)}
  </section>
}

function Comparison({rows,label,inputs}) {
  return <div style={{overflowX:'auto'}} role="region" aria-label={label} tabIndex={0}>
    <table className="w-full text-right text-sm">
      <thead><tr>{['Test', 'Money lasted', 'Lasted and met your leave-behind goal', 'Typical amount left (today’s dollars)', 'Average amount still needed when funds fell short (future dollars)', 'Typical age it first ran short', 'Average years it was short', 'Tests we couldn’t finish'].map(title =>
        <th key={title} className="p-2">{title}</th>)}</tr></thead>
      <tbody>{rows.map(row => <tr key={row.label} className="border-t">
        <th className="p-2 text-left">{inputs ? row.label.replace(/from (\d{4})$/,(_,year)=>'from '+yearLabel(Number(year),inputs)) : row.label}</th>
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
  const id = useId();
  const form = useRef(null);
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
      setResult({error:'We couldn’t finish the detailed tests. Your plan is unchanged.'});
      task.terminate();
    };
    task.postMessage({inputs, settings});
  }
    const fields = list => list.map(([key,label,value,min,max]) => <HelpField key={key} id={id+key} label={label} help={marketHelp[key]}>
    <input id={id+key} className="block w-full" name={key} type="number" required={key!=='legacy'} min={min} max={max} disabled={matchPlan && ['stockMean','stockVol','bondMean','bondVol'].includes(key)}
      step={label.includes('(%)') ? 'any' : 1} defaultValue={value} />
  </HelpField>);
  return <section className="risk-analysis space-y-3 rounded-lg border border-line-soft bg-surface p-5 text-sm shadow-sm">
    <details>
    <summary>More detailed tests (optional)</summary>
    <p className="notice">How would your plan have held up in past markets? These tests follow stocks, bonds, cash and inflation separately while you work and after you retire. They start with the growth rates above. Results can differ because cash interest and inflation can change each year, too.</p>
    <form ref={form} onSubmit={run} onChange={() => setResult(null)}>
      <fieldset disabled={busy} className="space-y-3">
        {detailed && <p>Essentials follow the categories and phases in your retirement budget.</p>}
        <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-3">{fields(detailed ? main.slice(1) : main)}
          <label>Number of tests<select name="count" className="block w-full">
            {[500,1000,5000,10000].map(n => <option key={n}>{n}</option>)}
          </select></label>
        </div>
        <label className="block"><input type="checkbox" name="stresses" /> Also test setbacks like higher medical bills, long-term care or a Social Security cut</label>
        <details onInvalidCapture={event => { event.currentTarget.open = true; }}>
          <summary>Adjust market assumptions</summary>
                    <label className="my-2 block"><input type="checkbox" checked={matchPlan} onChange={event => setMatchPlan(event.target.checked)} /> Use the growth and market swings in my plan</label>
          <p className="notice">{matchPlan ? 'The shaded fields describe how stocks and bonds differ. We adjust them so the overall growth and swings match your plan. Clear the box above to enter your own estimates. ' : 'The test now uses the numbers below instead of your plan’s, so its results can be very different from the test above. '}A larger “swing” means any one year’s return could be farther from the average.</p>
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-3">{fields(market)}</div>
          <label className="mt-3 block"><input type="checkbox" name="tails" defaultChecked /> Include more years with unusually large gains or losses</label>
          <label className="mt-2 block"><input type="checkbox" name="constantInflation" /> In past markets, use your plan’s inflation instead of what really happened</label>
        </details>
      </fieldset>
      <details className="my-3">
        <summary>How these tests work</summary>
        <p>Every spending choice is tested in the same random markets, so the comparison is fair. Your mix of stocks and bonds is reset once a year. Cash interest and inflation move around the numbers in your plan, and tax brackets move with inflation.</p>
        <p>If you enter extra years, each test adds a random number of years up to that limit. Investment fees from your plan are also taken out. Each setback test changes one thing at a time. The care test replaces any care cost you entered.</p>
        <p>Average growth is the arithmetic mean. The option for more unusually large gains or losses uses a Student t distribution with 5 degrees of freedom. Inflation has a −0.25 correlation with bonds and a 0.5 correlation with cash. The starting number is the random seed. The same number gives the same markets.</p>
      </details>
      {busy ? <button className="text-action" type="button" onClick={() => {worker.current.terminate(); setBusy(false);}}>Cancel</button>
        : <button className="primary-action" type="submit">Run the detailed tests</button>}
    </form>
    {busy && <p role="status">Running the tests… <progress aria-label="Running the tests"/></p>}
    {result?.error && <p role="alert" className="notice" data-level="problem">{result.error}{' '}
      <button type="button" className="text-action" onClick={()=>form.current.requestSubmit()}>Retry detailed tests</button>
    </p>}
    {empty && <RiskBlocked blockers={result.rows[0].blockers} onSetting={onSetting} onReview={onReview}/>}
    {result?.rows && !empty && <>
      <SpendingResults rows={result.rows}/>
      <Comparison rows={result.rows} inputs={inputs} label="All market tests"/>
      <p className="notice">“Money lasted” means every bill was paid to age {age}, or to the later age if you entered extra years. A higher number is better. If it shows a range, some tests could not be finished. “Typical” means half the tests were higher and half were lower. We calculate the size and timing of shortfalls only for tests where income and portfolio fell short.</p>
      <h4 className="font-semibold">What if you retired just as markets fell?</h4>
      <p>Each row uses up to three years of real returns from that time, starting when you retire. Then your plan’s own growth numbers take over. {result.constantInflation ? 'Inflation stays at your plan’s number.' : 'Those years also use the real inflation from that time.'} Sources: <a className="underline" href="https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html">NYU Stern returns</a>, <a className="underline" href="https://fred.stlouisfed.org/series/CPIAUCNS">BLS inflation</a></p>
      <Comparison rows={result.stress} label="Retiring during a downturn"/>
      <details>
        <summary>Every {result.duration}-year stretch of past markets</summary>
        <p>We replay your whole retirement in every full stretch between 1928 and 2025, with your spending never cut and {result.constantInflation?'your plan’s inflation':'the real inflation from that time'}. Future markets could behave differently.</p>
        {result.rolling.length ? <>
          <p><strong>Your money lasted your whole retirement in {result.rolling.filter(row => row.successRate === 1).length} of {result.rolling.length} stretches.</strong>{unfinished > 0 && ` We couldn’t finish ${unfinished}.`}</p>
          <Comparison rows={result.rolling} label="Past markets by starting year"/>
        </> : <p>Your retirement is longer than the market records we have.</p>}
      </details>
        </>}
    </details>
  </section>;
}

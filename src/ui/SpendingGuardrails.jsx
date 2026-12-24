import { useEffect, useMemo, useRef, useState } from 'react';
import { fmtMoneyFull } from '../finance/engine.js';
import { rateLabel } from './useSpendingSearch.js';
import { guardrailDefaults, guardrailPlan, guardrailPreview } from './guardrailModel.js';
import './SpendingGuardrails.css';

const money=n=>Number.isFinite(n)?fmtMoneyFull(n):'—';
const sign=n=>(Math.round(n)>0?'+':'')+money(n);

function MatchedMarkets({plan}) {
  const [state,setState]=useState({});
  const task=useRef(null);
  useEffect(()=>()=>task.current?.terminate(),[]);
  const {running,report,error,halfway}=state;
  function run() {
    task.current?.terminate();
    if (running) {setState({});return;}
    const fail=()=>setState({error:'The simulations did not finish. Try again.'});
    try {
      const worker=new Worker(new URL('./guardrail.worker.js',import.meta.url),{type:'module'});
      task.current=worker;
      setState({running:true});
      worker.onmessage=({data})=>{
        if (task.current!==worker) return;
        if (data.halfway) setState({running:true,halfway:true});
        else {worker.terminate();setState(data);}
      };
      worker.onerror=()=>{worker.terminate();fail();};
      worker.postMessage(plan);
    } catch {fail();}
  }
  const unresolved=report && (report.on.invalidRunCount || report.off.invalidRunCount);
  return <section>
    <div className="sg-line">
      <h3>How often would you need to cut?</h3>
      <button onClick={run}>{running?'Cancel simulations':'Test 500 matched markets'}</button>
    </div>
    <p>Compare both policies on the same 500 return paths using the planner’s standard market assumptions. These simulations replace any first-year loss and run on this device.</p>
    <div role="status">
      {running && <p>{halfway?'Testing with cuts…':'Testing without cuts…'}</p>}
      {error && <p>{error}</p>}
      {report && <>
        <div className="sg-numbers">
          <div>All bills paid without cuts<strong>{rateLabel(report.off.bounds)}</strong></div>
          <div>All bills paid with rule<strong>{rateLabel(report.on.bounds)}</strong></div>
          <div>Markets requiring a cut<strong>{report.on.invalidRunCount?'—':report.on.cutCount+' of '+report.count}</strong></div>
        </div>
        {unresolved ? <p>Unresolved paths without cuts · {report.off.invalidRunCount}. With cuts · {report.on.invalidRunCount}. Ranges include the unresolved paths.</p>
          : <p>{report.on.cutCount>0 && 'When cuts occurred, they lasted an average of '+report.on.avgCutYears.toFixed(1)+' years in total per simulation. '}
            Median ending savings at today’s prices were {money(report.off.realMedianEnd)} without cuts and {money(report.on.realMedianEnd)} with the rule.</p>}
        <p>These results estimate how often every bill gets paid under the modeled assumptions. Actual returns and spending can differ.</p>
      </>}
    </div>
  </section>;
}

function AnnualCuts({report,onYear}) {
  const [onlyCuts,setOnlyCuts]=useState(report.yearsCut>0);
  const rows=onlyCuts ? report.rows.filter(r=>r.cut>0) : report.rows;
  return <section>
    <div className="sg-line"><h3>Retirement years</h3>
      {report.yearsCut>0 && <label><input type="checkbox" checked={onlyCuts} onChange={e=>setOnlyCuts(e.target.checked)}/> Only years with cuts</label>}
    </div>
    <p>Prior change measures the previous year’s change in savings before adjusting for inflation. The first retirement year has no cut. Select a year to inspect the open plan without the preview.</p>
    <div className="sg-scroll" tabIndex={0} role="region" aria-label="Annual guardrail preview">
      <table>
        <thead><tr>{['Year','Age','Prior change','Cut','Spending after cut','Unpaid bills','End without rule','End with rule'].map(title=><th scope="col" key={title}>{title}</th>)}</tr></thead>
        <tbody>{rows.map(r=><tr key={r.year}>
          <th scope="row"><button onClick={()=>onYear(r.year)}>{r.year} →</button></th>
          <td>{r.age}{r.spouseAge!=null && ' / '+r.spouseAge}</td>
          <td>{r.priorChange==null?'—':(r.priorChange*100).toFixed(1)+'%'}</td>
          <td className={r.cut>0?'sg-cut':''}>{money(r.cut)}</td>
          <td>{money(r.spending)}</td><td>{money(r.unpaid)}</td>
          <td>{money(r.fixedEnding)}</td><td>{money(r.ending)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <p>Spending and unpaid bills use the proposed rule. Balances are measured at year end. Displayed percentages are rounded. The rule uses the full change.</p>
  </section>;
}

function finding({off,on,yearsCut}) {
  if (!yearsCut) return 'No spending cuts in this test';
  if (off.firstGap && !on.firstGap) return 'The cuts cover the shortfall in this test';
  if (off.firstGap && on.firstGap && off.firstGap!==on.firstGap) return 'The first unpaid bill moves from '+off.firstGap+' to '+on.firstGap;
  if (on.firstGap) return 'Some bills still go unpaid in '+on.firstGap;
  return 'Both approaches cover the bills in this test';
}

function GuardrailEditor({inputs,real,onApply,onSave,onYear,onPage}) {
  const current=inputs.mode==='couple'?inputs.couple.shared:inputs;
  const original=guardrailDefaults(inputs);
  const [rule,setRule]=useState(original);
  const [draft,setDraft]=useState(original);
  const enabled=current.flexibleSpending!==false;
  const preview=useMemo(()=>{
    try {return guardrailPreview(inputs,rule,real);}
    catch(error){return {error:error.message};}
  },[inputs,rule,real]);
  const change=(field,value)=>setDraft({...draft,[field]:value});
  const field=(key,label)=><label>{label}
    <input type="number" required min="0" max="100" step="any" value={draft[key]} onChange={e=>change(key,e.target.value)}/>
  </label>;
  const stale=draft!==rule;
  const same=enabled && original.trigger===Number(rule.trigger) && original.cut===Number(rule.cut);
  const {off,on,yearsCut,largest,rows,plan,totalCut,notices}=preview;
  return <div className="sg-view">
    <section>
      <div className="sg-line">
        <h3>When to reduce spending</h3>
        <span className="sg-status">Open plan · {enabled?'Cut '+original.cut+'% after a drop over '+original.trigger+'%':'Automatic cuts off'}</span>
      </div>
      <p>After retirement, a drop in total savings greater than the trigger reduces the next year’s lifestyle budget. Each year starts from its scheduled amount. A cut continues only if the rule triggers again. Withdrawals and deposits affect the drop, along with market returns.</p>
      <form onSubmit={event=>{event.preventDefault();setRule(draft);}}>
        <div className="sg-grid">
          {field('trigger','Savings drop over (%)')}
          {field('cut','Lifestyle cut (%)')}
          <label>Market test<select value={draft.market} onChange={e=>change('market',e.target.value)}>
            <option value="loss">First retirement loss</option>
            <option value="plan">Open plan returns</option>
          </select></label>
          {draft.market==='loss' && field('loss','First-year loss (%)')}
        </div>
        <p>Both projections use identical investment returns before fees. {draft.market==='loss'
          ? 'The example loss replaces the first projected retirement return for this test only.'
          : 'This test includes any first-year override in the open plan.'}</p>
        <p>Healthcare, scheduled bills and debt payments stay outside the cut. {current.lifestyleBudget?.enabled
          ? 'Your detailed budget protects essentials and any separate survivor amount.'
          : 'The simple budget treats all lifestyle spending as adjustable. Use Retirement budget to protect essential categories.'}</p>
        <div className="sg-actions">
          <button className="primary-action">Preview rule</button>
          <button type="button" onClick={()=>{setDraft(original);setRule(original);}}>Reset preview</button>
          <button type="button" onClick={()=>onPage('special')}>Open spending cut settings →</button>
        </div>
      </form>
    </section>
    {stale ? <p role="status" className="sg-note">Preview the edited rule to see results and save changes.</p>
      : preview.error ? <p role="alert" className="sg-note">{preview.error}</p> : <>
      <section>
        <div className="sg-line"><h3>{finding(preview)}</h3>
          <span>{real?'Today’s dollars':'Future dollars'} · {current.projectionStartYear ?? rows[0].year}–{rows.at(-1).year}</span></div>
        <div className="sg-numbers">
          <div>Retirement years with cuts<strong>{yearsCut} of {rows.length}</strong></div>
          <div>Total spending cut<strong>{money(totalCut)}</strong></div>
          <div>Change in ending savings<strong>{sign(on.ending-off.ending)}</strong></div>
        </div>
        {largest && <p>Largest cut · <b>{money(largest.cut)}</b> in {largest.year}, equivalent to {money(largest.cut/12)} per month over that year.</p>}
        <div className="sg-scroll" tabIndex={0} role="region" aria-label="Rule comparison">
          <table><thead><tr><th scope="col">Policy</th><th scope="col">First unpaid bill</th><th scope="col">Total unpaid</th><th scope="col">Ending savings</th></tr></thead>
            <tbody>{[off,on].map((r,i)=><tr key={i}><th scope="row">{i?'Proposed rule':'No cuts'}</th>
              <td>{r.firstGap ?? 'None'}</td><td>{money(r.unpaid)}</td><td>{money(r.ending)}</td></tr>)}</tbody>
          </table>
        </div>
        {notices.length>0 && <details><summary>{notices.length} financial notes for this test</summary>
          <ul>{notices.map(note=><li key={note}>{note}</li>)}</ul></details>}
      </section>
      <MatchedMarkets key={JSON.stringify(plan)} plan={plan}/>
      <section>
        <h3>Use this rule in market simulations</h3>
        <p>Save or apply a {Number(rule.cut)}% cut after a drop over {Number(rule.trigger)}%. {rule.market==='loss' && 'The sample loss stays in this preview. '}The main steady-return projection still uses scheduled spending without cuts.</p>
        <div className="sg-actions">
          <button className="primary-action" disabled={same} onClick={()=>onApply(plan)}>{same?'Rule already active':'Apply to working plan'}</button>
          <button onClick={()=>onSave(plan,'Spending rule · '+Number(rule.cut)+'% cut after a drop over '+Number(rule.trigger)+'%')}>Save rule as new plan</button>
          {enabled && <button onClick={()=>onApply(guardrailPlan(inputs,original,false))}>Turn off cuts in working plan</button>}
        </div>
      </section>
      <AnnualCuts key={JSON.stringify(rule)} report={preview} onYear={onYear}/>
    </>}
  </div>;
}

export function SpendingGuardrails(props) {
  if (!props.results.summary.calculationValid || !props.results.yearlyData.length)
    return <p role="alert">Resolve the open plan’s calculation warnings before testing spending cuts.</p>;
  return <GuardrailEditor key={JSON.stringify(props.inputs)} {...props}/>;
}

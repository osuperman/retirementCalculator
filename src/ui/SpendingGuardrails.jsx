import { yearLabel, yearSpan } from './yearLabels.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fmtMoneyFull } from '../finance/engine.js';
import { moneyRole } from './moneyRoles.js';
import { SpendingCutResults } from './SpendingCutResults.jsx';
import { guardrailDefaults, guardrailPlan, guardrailPreview } from './guardrailModel.js';
import { Area, Bar, Line } from 'recharts';
import { AgeRoad } from './AgeRoad.jsx';
import { YearChart } from './AccountChart.jsx';
import { PaleBar } from './PaleBar.jsx';
import { ChartTooltip } from './ChartTooltip.jsx';
import { SaleNotice } from './HomeSale.jsx';
import { InheritanceNotice } from './InheritanceNotice.jsx';
import { Fold } from './SectionRow.jsx';
import { YearControls } from './ProjectionExplorer.jsx';
import { EverydayComparison } from './SpendingPreviews.jsx';
import { ProjectionBlocker, ProjectionNotices } from './ProjectionNotices.jsx';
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
    const fail=()=>setState({error:'We couldn’t finish comparing the two approaches. Please run the test again.'});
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
    <h3>How often might you need to spend less?</h3>
    <p>Compare your spending rule with keeping spending unchanged. Both tests run on this device and use the same 500 simulated markets. The planner’s usual market assumptions replace any first-year loss you entered for this test.</p>
    <button className="secondary-action sg-run" onClick={run}>{running?'Cancel simulations':'Test 500 matched markets'}</button>
    <div role="status">
      {running && <p>{halfway?'Testing with cuts…':'Testing without cuts…'}</p>}
      {error && <p>{error}</p>}
      {report && <>
        <SpendingCutResults count={report.count} fixed={report.off.bounds} flexible={report.on.bounds} cuts={report.on}/>
        {unresolved ? <p>We couldn’t finish {report.off.invalidRunCount} tests without cuts and {report.on.invalidRunCount} with the rule. The ranges allow for those missing results.</p>
          : <p>The median ending portfolio value in today’s dollars was {money(report.off.realMedianEnd)} without cuts and {money(report.on.realMedianEnd)} with the rule.</p>}
        <p>These estimates depend on the returns and spending in the tests. Your experience could be different.</p>
      </>}
    </div>
  </section>;
}

// Retirement years only, so the years when a cut can happen get the whole width.
function RuleCharts({preview,real,year,onSelect}) {
  const {rows,tested,off,on,largest,yearsCut,sales,deposits}=preview;
  const raw=tested.yearlyData.filter(row=>row.phase!=='accumulation');
  const index=rows.findIndex(row=>row.year===year);
  const row=rows[index];
  const same=off.firstGap===on.firstGap;
  const events=[
    {year:on.firstGap,type:'shortfall',label:same ? 'First shortfall' : 'First shortfall with the rule'},
    ...same ? [] : [{year:off.firstGap,type:'shortfall',label:'First shortfall without cuts'}],
    {year:largest?.year,type:'cut',label:'Largest cut'},
  ];
  const basis=real?'today’s dollars':'future dollars';
  const chart={rows,raw,year,onSelect,tooltip:<ChartTooltip lines sales={sales} deposits={deposits} formatter={money}
    labelFormatter={value=>yearLabel(value,rows)+', '+basis}/>};
  return <div className="projection-view">
    <div className="pv-trip">
      <YearControls rows={rows} index={index} onSelect={onSelect} label="Spending rule year" heading=""/>
      <AgeRoad rows={raw} summary={tested.summary} year={year} onSelect={onSelect} events={events}/>
      <div className="pv-worth" aria-live="polite" aria-atomic="true">
        <h4>Year-end portfolio value</h4>
        <strong className="pv-value">{money(row.ending)}</strong>
        <p className="pv-start">Without cuts <b>{money(row.fixedEnding)}</b></p>
      </div>
      <div className="pv-flow" aria-live="polite" aria-atomic="true">
        <h4>Annual spending</h4>
        <dl>
          {yearsCut>0 && <div><dt><i aria-hidden="true" data-pale/>Spending cut</dt><dd>{money(row.cut)}</dd></div>}
          <div><dt>With the rule</dt><dd data-money={moneyRole(row.spending,'out')}>{money(row.spending)}</dd></div>
          <div><dt>Without cuts</dt><dd data-money={moneyRole(row.fixedSpending,'out')}>{money(row.fixedSpending)}</dd></div>
          <div className={row.unpaid>0?'pv-gap':''}><dt>Amount still needed</dt><dd data-money={moneyRole(row.unpaid,'gap')}>{money(row.unpaid)}</dd></div>
        </dl>
      </div>
      <YearChart {...chart} className="pv-curve" lines={['ending','fixedEnding']} parts={2}
        label="Year-end portfolio value with the rule and without cuts. Select a year for details.">
        <Area dataKey="ending" name="With the rule" fill="var(--chart-fill)" fillOpacity={1} type="linear" stroke="var(--chart-savings)" strokeWidth={2.5} isAnimationActive={false}/>
        <Line dataKey="fixedEnding" name="Without cuts" type="linear" stroke="var(--chart-comparison)" strokeDasharray="6 4" strokeWidth={2} dot={false} isAnimationActive={false}/>
      </YearChart>
      {yearsCut>0 && <YearChart {...chart} className="pv-bars" stack={['cut']} parts={2} label="Spending cut each year. Select a year for details.">
        <Bar dataKey="cut" name="Spending cut" fill="var(--chart-savings)" shape={<PaleBar/>} isAnimationActive={false}/>
      </YearChart>}
    </div>
    <ul className="chart-key" aria-hidden="true">
      <li><i data-line="area"/>Portfolio with the rule</li><li><i data-line="other"/>Portfolio without cuts</li>{yearsCut>0 && <li><i data-pale/>Spending cut</li>}
    </ul>
    {(sales.length>0 || deposits.length>0) && <div className="pv-marks"><SaleNotice sale={sales[0]} onSelect={onSelect}/><InheritanceNotice deposit={deposits} onSelect={onSelect}/></div>}
    {row.essentialBudget!=null && <p>Full-year essentials in your budget: <span data-money={moneyRole(row.essentialBudget,'out')}>{money(row.essentialBudget)}</span> at today’s prices, before partial-year and survivor adjustments.</p>}
  </div>;
}

function AnnualCuts({report,onYear}) {
  const [onlyCuts,setOnlyCuts]=useState(report.yearsCut>0);
  const rows=onlyCuts ? report.rows.filter(r=>r.cut>0) : report.rows;
  return <section className="sg-years">
    <div className="sg-line"><h3>Retirement years</h3>
      {report.yearsCut>0 && <label><input type="checkbox" checked={onlyCuts} onChange={e=>setOnlyCuts(e.target.checked)}/> Only years with cuts</label>}
    </div>
    <p>“Prior change” shows how much your portfolio value rose or fell last year before adjusting for inflation. You won’t see a cut in your first year of retirement. Choose a year to see your current plan without the preview.</p>
    <div className="sg-scroll" tabIndex={0} role="region" aria-label="Annual guardrail preview">
      <table>
        <thead><tr>{['Year and age','Prior change','Cut','Spending after cut','Amount still needed','End without rule','End with rule'].map(title=><th scope="col" key={title}>{title}</th>)}</tr></thead>
        <tbody>{rows.map(r=><tr key={r.year}>
          <th scope="row"><button className="text-action" onClick={()=>onYear(r.year)}>{yearLabel(r.year,report.rows)}</button></th>

          <td>{r.priorChange==null?'—':(r.priorChange*100).toFixed(1)+'%'}</td>
          <td className={r.cut>0?'sg-cut':''}>{money(r.cut)}</td>
          <td data-money={moneyRole(r.spending,'out')}>{money(r.spending)}</td><td data-money={moneyRole(r.unpaid,'gap')}>{money(r.unpaid)}</td>
          <td>{money(r.fixedEnding)}</td><td>{money(r.ending)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <p>Spending and any amount still needed reflect the proposed rule. Balances are for the end of each year. We round percentages for display and use the full amounts to decide when a cut applies.</p>
  </section>;
}

function finding({off,on,yearsCut,plan}) {
  if (!yearsCut) return 'No spending cuts in this test';
  if (off.firstGap && !on.firstGap) return 'The cuts cover the shortfall in this test';
  if (off.firstGap && on.firstGap && off.firstGap!==on.firstGap) return 'The first shortfall moves from '+yearLabel(off.firstGap,plan)+' to '+yearLabel(on.firstGap,plan);
  if (on.firstGap) return 'You could still fall short in '+yearLabel(on.firstGap,plan);
  return 'Both approaches cover the bills in this test';
}

function GuardrailEditor({inputs,results,real,onApply,onSave,onYear,onSetting,onGo,initialYear}) {
  const current=inputs.mode==='couple'?inputs.couple.shared:inputs;
  const original=guardrailDefaults(inputs);
  const [rule,setRule]=useState(original);
  const [draft,setDraft]=useState(original);
  const [picked,setPicked]=useState(initialYear);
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
  const year=rows && (rows.find(row=>row.year===picked) ?? largest ?? rows[0]).year;
  return <div className="sg-view">
    <section className="sg-rule">
      <form onSubmit={event=>{event.preventDefault();setRule(draft);setPicked(null);}}>
        <div className="sg-line"><h3>When to reduce spending</h3></div>
        <p>If your portfolio value falls by more than the percentage you choose, you’ll spend less the following year. <span className="sg-status">Current plan: {enabled?'Cut '+original.cut+'% after a drop over '+original.trigger+'%':'Automatic cuts off'}</span></p>
        <div className="sg-grid">
          {field('trigger','Portfolio drops by more than (%)')}
          {field('cut','Lifestyle cut (%)')}
          <label>Market test<select value={draft.market} onChange={e=>change('market',e.target.value)}>
            <option value="loss">First retirement loss</option>
            <option value="plan">Current plan returns</option>
          </select></label>
          {draft.market==='loss' && field('loss','First-year loss (%)')}
          <div className="sg-actions">
            <button className="primary-action">Preview rule</button>
            <button className="text-action" type="button" onClick={()=>{setDraft(original);setRule(original);}}>Reset preview</button>
          </div>
        </div>
      </form>
    </section>
    {stale ? <p role="status" className="notice sg-note" data-level="warning">Preview the edited rule to see results and save changes.</p>
      : preview.error ? <p role="alert" className="notice sg-note" data-level="warning">{preview.error}</p> : <>
      <section className="sg-results">
        <div className="sg-line"><h3 role="status">{finding(preview)}</h3>
          <span>{real?'Today’s dollars':'Future dollars'}, {yearSpan(current.projectionStartYear ?? rows[0].year,rows.at(-1).year,plan)}</span></div>
        <RuleCharts preview={preview} real={real} year={year} onSelect={setPicked}/>
        <div className="sg-numbers">
          <div>Retirement years with cuts<strong>{yearsCut} of {rows.length}</strong></div>
          <div>Total spending cut<strong>{money(totalCut)}</strong></div>
          <div>Change in ending portfolio value<strong>{sign(on.ending-off.ending)}</strong></div>
        </div>
        {largest && <p>Largest cut: <b>{money(largest.cut)}</b> in {yearLabel(largest.year,rows)}, equivalent to {money(largest.cut/12)} per month over that year.</p>}
        {yearsCut>0 && <p>Years with a cut: {rows.filter(r=>r.cut>0).map(r=>yearLabel(r.year,rows)).join('; ')}.</p>}
        <p>We show total expenses under each approach. The rule cuts everyday spending only. Other costs, including healthcare, may also change as withdrawals change.</p>
        <div className="sg-scroll" tabIndex={0} role="region" aria-label="Rule comparison">
          <table><thead><tr><th scope="col">Policy</th><th scope="col">First year with a shortfall</th><th scope="col">Total still needed</th><th scope="col">Ending portfolio value</th></tr></thead>
            <tbody>{[off,on].map((r,i)=><tr key={i}><th scope="row">{i?'Proposed rule':'No cuts'}</th>
              <td>{r.firstGap ? yearLabel(r.firstGap,plan) : 'None'}</td><td data-money={moneyRole(r.unpaid,'gap')}>{money(r.unpaid)}</td><td>{money(r.ending)}</td></tr>)}</tbody>
          </table>
        </div>
        <Fold title="How this test works" value={rule.market==='loss'?'First-year loss of '+Number(rule.loss)+'%':'Your plan’s returns'}>
          <p>Your usual budget returns the year after that unless it falls enough to trigger another cut. Withdrawals and deposits count, along with investment returns.</p>
          <p>Both projections use identical investment returns before fees. {draft.market==='loss'
            ? 'The example loss replaces the first projected retirement return for this test only.'
            : 'This test keeps any return you set for your first year of retirement.'}</p>
          <p>Healthcare, scheduled bills and debt payments stay outside the cut. {current.lifestyleBudget?.enabled
            ? 'Your detailed budget protects essentials and any separate survivor amount.'
            : <>With a simple budget, cuts can affect all your everyday spending. To protect essentials, <button type="button" className="text-action" onClick={()=>onGo({tab:'lifestyle'})}>review everyday costs in retirement</button>.</>}</p>
        </Fold>
        <ProjectionNotices {...{inputs,results,notices,onSetting,onGo,onYear}}/>
      </section>
      <MatchedMarkets key={JSON.stringify(plan)} plan={plan}/>
      <section className="sg-use">
        <h3>Use this rule in market simulations</h3>
        <p>Previewing a rule leaves your plan unchanged. Apply it to use it in your plan’s market simulations, or save it in a new plan.</p>
        <p>Save or apply a {Number(rule.cut)}% cut after a drop over {Number(rule.trigger)}%. {rule.market==='loss' && 'The sample loss stays in this preview. '}The steady-return estimate in Summary still uses your original spending amounts.</p>
        <div className="sg-actions">
          <button className="primary-action" disabled={same} onClick={()=>onApply(plan)}>{same?'Rule already active':'Apply to current plan'}</button>
          <button className="text-action" onClick={()=>onSave(plan,'Spending rule: '+Number(rule.cut)+'% cut after a drop over '+Number(rule.trigger)+'%')}>Save rule as new plan</button>
          {enabled && <button className="text-action" onClick={()=>onApply(guardrailPlan(inputs,original,false))}>Turn off cuts in current plan</button>}
          <button className="text-action" type="button" onClick={()=>onGo({tab:'settings',page:'special',section:'Possible spending and Social Security cuts'})}>Edit possible spending and Social Security cuts</button>
        </div>
      </section>
      <AnnualCuts key={JSON.stringify(rule)} report={preview} onYear={onYear}/>
    </>}
  </div>;
}

export function SpendingGuardrails(props) {
  if (!props.results.summary.calculationValid || !props.results.yearlyData.length)
    return <ProjectionBlocker {...props}>We need a projection before we can test spending cuts.</ProjectionBlocker>;
  return <>
    <GuardrailEditor key={JSON.stringify(props.inputs)} {...props}/>
    <EverydayComparison preview={props.eventPreview}/>
  </>;
}

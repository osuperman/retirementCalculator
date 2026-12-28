import { confirmAction } from './confirmAction.js';
import { useEffect, useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from './ChartTooltip.jsx';
import { MoneyYearPanel } from './MoneyYearPanel.jsx';
import { fieldMoneyRole, moneyRole } from './moneyRoles.js';
import { homeSaleFor } from './homeSale.js';
import { SaleNotice, SaleAmount } from './HomeSale.jsx';
import { saleMarker, inheritanceMarkers } from './saleMarker.jsx';
import { InheritanceNotice } from './InheritanceNotice.jsx';
import { inheritancesFor } from './inheritance.js';
import { yearLabel, yearTick } from './yearLabels.js';
import { RothSideBySide } from './RothSideBySide.jsx';
import { fmtMoneyFull, getDisplayInputs } from '../finance/engine.js';
import { rateLabel } from './useSpendingSearch.js';
import { goals, leadYear, ownersFor, rankRoth, scheduleYears } from './rothAnalysis.js';
import './RothExplorer.css';

const money = value => Number.isFinite(value) ? fmtMoneyFull(value) : '—';
const compact = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1});
const delta = value => (Math.round(value)>0?'+':'')+money(value);
const annualRole = (measure,value) => fieldMoneyRole(measure==='primary' || measure==='spouse' ? 'conversion' : measure,value);
const charts = {conversion:'Moved to Roth',tax:'Income tax and penalties',medical:'Healthcare',surcharge:'Medicare surcharges',
  subsidy:'Marketplace premium assistance',rmd:'Required withdrawals',deferred:'Traditional balances',roth:'Roth balances',wealth:'Estimated after-tax portfolio value',unpaid:'Amount still needed for expenses'};
const createWorker = () => new Worker(new URL('./rothExplorer.worker.js',import.meta.url),{type:'module'});
const fail = 'We couldn’t finish comparing these schedules. Check your assumptions and try again.';
const taxRates = [0,10,12,15,20,22,24,28,30,32,35,37,40];

function CustomSchedule({owners, years, results, schedule, onTest}) {
  return <details className="rx-custom">
    <summary>Build an annual schedule</summary>
    <p>Enter how much you’d like to convert each year in today’s dollars. Leave a year blank to skip it. This schedule replaces your manual settings, even after Social Security starts. You can only convert what’s available in the account. After making changes, choose “Test this schedule” again.</p>
    <form onSubmit={e=>{
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      const next = Object.fromEntries(owners.map(o=>[o,{}]));
      for (const {ages} of years) for (const [owner,age] of Object.entries(ages)) {
        const amount = Number(data.get(owner+age));
        if (amount>0) next[owner][age] = amount;
      }
      onTest(next);
    }}>
      <div className="rx-scroll rx-years" tabIndex={0} role="region" aria-label="Annual Roth targets">
        <table><thead><tr><th>Year</th>{owners.map(o=><th key={o}>{o==='individual'?'You':o==='primary'?'Primary':'Spouse'} ($)</th>)}</tr></thead>
          <tbody>{years.map(({year,ages})=><tr key={year}><th scope="row">{yearLabel(year,results)}</th>
            {owners.map(o=><td key={o}>{ages[o] == null ? '—' :
              <label>Age {ages[o]} <input type="number" name={o+ages[o]} min={0} max={1e12} step="any" placeholder="0"
                aria-label={o+' conversion for '+yearLabel(year,results)} defaultValue={schedule?.[o]?.[ages[o]] ?? ''}/></label>}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
      <button className="primary-action">Test this schedule</button>
    </form>
  </details>;
}

function MatchedTest({current, choice}) {
  const [start,setStart] = useState(0);
  const [report,setReport] = useState({});
  useEffect(()=>{
    if (!start) return;
    let worker;
    try {
      worker = new Worker(new URL('../finance/pairedMarkets.worker.js',import.meta.url),{type:'module'});
      worker.onmessage=({data})=>{
        setReport(data);
        if (data.error || data.scores) worker.terminate();
      };
      worker.onerror=()=>{setReport({error:fail});worker.terminate();};
      worker.postMessage({inputs:[current.plan,choice.plan],source:0});
    } catch {setReport({error:fail});}
    return ()=>worker?.terminate();
  },[current,choice,start]);
  const running = start && !report.scores && !report.error;
  return <section className="rx-markets">
    <h4>How often were all bills paid?</h4>
    <p>To make this a fair comparison, both plans use the same 500 simulated markets. These tests leave spending unchanged and replace any market drop you’ve set for the first year.</p>
    <button type="button" className="metric-jump" onClick={()=>{setReport({}); setStart(running?0:start+1);}}>
      {running?'Cancel test':report.scores?'Run again':'Run 500 matched simulations'}</button>
    <div role="status">
      {running ? <progress aria-label="Matched tests" value={report.done||0} max={500}/> : null}
      {report.error && <p>{report.error}</p>}
      {report.scores && <p>Open plan <strong>{rateLabel(report.scores[0])}</strong> · {choice.name} <strong>{rateLabel(report.scores[1])}</strong>.
        {report.scores.some(s=>s.unresolved>0) && ' A range means some tests couldn’t finish.'} Different investment returns could change these results.</p>}
    </div>
  </section>;
}

function Annual({current,choice,couple,real,selectedYear,onSelectYear,onYear,homeSale,events}) {
  const [measure,setMeasure] = useState('conversion');
  const sale=measure==='wealth' ? homeSale : null;
  const deposits=measure==='wealth' ? events : [];
  const gifts=inheritanceMarkers(deposits);
  const data = choice.series.map((row,i)=>({year:row.year, age:row.age, spouseAge:row.spouseAge,
    now:current.series[i][measure], proposed:row[measure]}));
  const year = leadYear(current,choice);
  const selected=data.find(r=>r.year===selectedYear) || data[0];
  const columns = couple ? {...charts,primary:'Primary conversion',spouse:'Spouse conversion'} : charts;
  return <section data-jump="roth-years">
    <div className="rx-controls">
      <h4>Year by year</h4>
      <label>Show <select value={measure} onChange={event=>setMeasure(event.target.value)}>
        {Object.entries(columns).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
    </div>
    <p><span className="rx-open">━━ Current plan</span> · <strong className="rx-proposal">– – {choice.name}</strong></p>
    <MoneyYearPanel title={columns[measure]} rows={data} year={selected.year} pick={onSelectYear} real={real}
      legend={<><SaleNotice sale={sale} onSelect={onSelectYear}/><InheritanceNotice deposit={deposits} onSelect={onSelectYear}/></>}
      fields={[[current.name,money(selected.now),annualRole(measure,selected.now)],
        [choice.name,money(selected.proposed),annualRole(measure,selected.proposed)],['Change',delta(selected.proposed-selected.now)]]}
      onYear={year=>onYear(year,'taxes')} link={'Current plan taxes in '+yearLabel(selected.year,current.series)}>
    <div className="rx-chart">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={data} margin={{top:10+gifts.space,right:24,left:0,bottom:0}} accessibilityLayer
          onClick={point=>{if (point?.activeLabel!=null) onSelectYear(Number(point.activeLabel));}}>
          <CartesianGrid vertical={false} stroke="var(--line-soft)"/>
          <XAxis dataKey="year" tickFormatter={year=>yearTick(year,data)} interval="preserveStartEnd" minTickGap={22} tick={{fontSize:12}}/>
          <YAxis width={64} tickFormatter={v=>compact.format(v)} tick={{fontSize:12}}/>
          <Tooltip content={<ChartTooltip lines deposits={deposits} sales={[sale]}/>} formatter={money} labelFormatter={year=>yearLabel(year,data)+' · '+(real?'Today’s dollars':'Future dollars')} isAnimationActive={false}/>
          <Line dataKey="now" name="Current plan" stroke="var(--chart-savings)" dot={data.length===1} strokeWidth={2.5} isAnimationActive={false}/>
          <Line dataKey="proposed" name={choice.name} stroke="var(--chart-comparison)" strokeDasharray="6 4" dot={data.length===1} strokeWidth={2.5} isAnimationActive={false}/>
          <ReferenceLine x={selected.year} stroke="var(--chart-milestone)" strokeDasharray="4 3" strokeWidth={2} isFront/>
          {saleMarker(sale)}
            {gifts.lines}
        </LineChart>
      </ResponsiveContainer>
    </div>
    </MoneyYearPanel>
    <p>{year ? 'Starting in '+yearLabel(year,data)+', this schedule could leave you with a higher estimated after-tax portfolio value than your current plan every year.' : 'This schedule doesn’t consistently leave you with a higher estimated after-tax portfolio value than your current plan through the final year.'}</p>
    <details><summary>Annual figures and projected conversions</summary>
      <div className="rx-scroll rx-years" tabIndex={0} role="region" aria-label="Annual conversion comparison">
        <table><thead><tr><th>Year</th><th>Open plan<br/>{columns[measure]}</th><th>Selected<br/>{columns[measure]}</th>
          <th>Change</th><th>Moved to Roth</th>{couple && <><th>Primary</th><th>Spouse</th></>}</tr></thead>
          <tbody>{data.map(({year,now,proposed},i)=><tr key={year}><th>{yearLabel(year,data[i])}{sale?.year===year && <SaleAmount sale={sale}/>}</th>
            <td data-money={annualRole(measure,now)}>{money(now)}</td>
            <td data-money={annualRole(measure,proposed)}>{money(proposed)}</td>
            <td>{delta(proposed-now)}</td>
            <td data-money={moneyRole(choice.series[i].conversion,'transfer')}>{money(choice.series[i].conversion)}</td>
            {couple && <><td data-money={moneyRole(choice.series[i].primary,'transfer')}>{money(choice.series[i].primary)}</td>
              <td data-money={moneyRole(choice.series[i].spouse,'transfer')}>{money(choice.series[i].spouse)}</td></>}</tr>)}</tbody>
        </table>
      </div>
    </details>
  </section>;
}

function Comparison({choices,goal,onGoal,custom,real,onApply,onSave,selectedYear,onSelectYear,onYear,homeSale,events}) {
  const [selection,select] = useState(custom?'Custom schedule':'');
  const [limits,setLimits] = useState(null);
  const [failure,setFailure] = useState('');
  const current = choices[0];
  const spending = goal==='spending';
  const loading = spending && !limits?.complete;
  useEffect(()=>{
    if (!loading) return;
    let worker;
    try {
      worker=createWorker();
      worker.onmessage=({data})=>{
        if (data.error) setFailure(data.error);
        else setLimits(old=>({...old,...(data.complete?{complete:true}:{[data.name]:data.limit})}));
        if (data.complete || data.error) worker.terminate();
      };
      worker.onerror=()=>{setFailure(fail);worker.terminate();};
      worker.postMessage({limits:choices.filter(c=>c.valid).map(({name,plan})=>({name,plan}))});
    } catch {setFailure(fail);}
    return ()=>worker?.terminate();
  },[choices,loading]);
  const best = !loading && rankRoth(choices,goal,limits);
  const choice = choices.find(c=>c.name===selection) || (best && best!==current ? best :
    choices.find((c,i)=>i && c.valid && c.conversion!==current.conversion) || choices[1]);
  const couple = current.plan.mode==='couple';
  const limitText = c=>{
    const l=limits?.[c.name];
    if (!l) return c.valid?'Checking…':'—';
    if (l.amount==null) return 'Unavailable';
    return money(l.amount)+(l.status==='capped'?'+':l.unresolved?' (partial)':'');
  };
  return <>
    <div className="rx-controls">
      <label>Compare by <select value={goal} onChange={e=>{select('');setFailure('');onGoal(e.target.value);}}>
        {Object.entries(goals).map(([key,title])=><option key={key} value={key}>{title}</option>)}
      </select></label>
      {loading && <button className="metric-jump" onClick={()=>onGoal('wealth')}>Stop spending search</button>}
    </div>
    <p role="status" className="rx-outcome">{loading ? failure || 'We’re checking how much you could spend each year with each schedule. This can take a minute.' :
      best ? <>Best match for your goal · <strong>{best.name}</strong> · {spending ? limitText(best) : <span data-money={fieldMoneyRole(goal,best[goal])}>{money(best[goal])}</span>}</> :
        'Each schedule needs a closer look. Check when your income and portfolio might fall short and review the reasons in the table.'}</p>
    <p>{real?'Today’s':'Future'} dollars · Figures cover the full plan. Choose a strategy to compare it with your current plan. SS means Social Security.</p>
    {spending && <p>We test annual spending in $500 steps up to $250,000, in today’s dollars, with healthcare counted separately. A “+” means we reached the test limit. We leave out incomplete results. A plan that falls short today may still qualify at a lower budget.</p>}
    <div className="rx-controls">
      <label>Compare my plan with <select value={choice.name} onChange={e=>select(e.target.value)}>
        {choices.slice(1).map(c=><option key={c.name}>{c.name}</option>)}
      </select></label>
      <button className="metric-jump" onClick={()=>select('')}>Reset selection</button>
    </div>
    {choice.valid && <RothSideBySide current={current} choice={choice} real={real}/>}
    {choice.issues.length>0 && <p className="rx-caution" role="status">{choice.issues.join(' · ')}{choice.unpaid>0 && <> · <span data-money={moneyRole(choice.unpaid,'gap')}>{money(choice.unpaid)}</span> still needed to cover expenses</>}</p>}
    <details className="rx-all">
    <summary>Compare all {choices.length} options and see what needs attention</summary>
    <div className="rx-scroll" tabIndex={0} role="region" aria-label="Roth strategy results">
      <table><thead><tr><th>Strategy</th>{spending && <th>Spending limit</th>}<th>Converted</th><th>Estimated after-tax portfolio value</th><th>Tax</th><th>Health costs</th><th>RMDs</th><th>Medicare extra</th><th>ACA help</th><th>Checks</th></tr></thead>
        <tbody>{choices.map(c=><tr key={c.name} className={c===choice?'rx-selected':''}>
          <th scope="row">{c===current?'Open plan':<button aria-pressed={c===choice} onClick={()=>select(c.name)}>{c.name}</button>}</th>
          {spending && <td>{limitText(c)}</td>}
          {['conversion','wealth','tax','medical','rmd','surcharge','subsidy'].map(key=>
            <td key={key} data-money={c.valid ? fieldMoneyRole(key,c[key]) : undefined}>{c.valid?money(c[key]):'—'}</td>)}
          <td>{c.issues.join(' · ') || 'Clear'}</td>
        </tr>)}</tbody>
      </table>
    </div>
    </details>
    <details className="rx-method"><summary>How strategies and checks work</summary>
      <p>Each percentage refers to a federal income tax bracket. The idea is to convert enough to reach the top of that bracket. How much you can convert depends on your balance and required withdrawals. {couple ? 'We split the household target equally among retired account owners. The $25,000 options test converting that much each year before the person named starts Social Security.' : 'If you see a Marketplace or Medicare option, it aims to keep income below the estimated threshold.'}</p>
      <p>Tax includes your working years and estimated penalties. Payroll taxes are separate. Health costs already reflect estimated subsidies and Medicare surcharges. Required withdrawals here exclude inherited accounts. To estimate after-tax portfolio value, we apply your chosen rate to the untaxed portion of your remaining tax-deferred balances.</p>
      <p>We leave a strategy out of the ranking if we can’t finish the calculation or it misses a tax or income target. We also leave it out if it requires deeper spending cuts or uses more protected cash than “No conversions.” If two strategies tie, the one with a higher estimated after-tax portfolio value at the end comes first. Applying a schedule fixes the amounts, so check them again if your plan changes.</p>
    </details>
    <section>
      <h4>{choice.name} compared with your current plan</h4>
      {choice.valid && <>
        <p>Preview only. The amounts in your current plan won’t change until you apply this schedule.</p>
        <div className="rx-actions">
          <button className="primary-action" onClick={()=>onSave(choice.plan,'Roth · '+choice.name)}>Save a separate plan</button>
          <button className="metric-jump" onClick={async()=>{if(await confirmAction('Replace your current Roth conversion schedule with '+choice.name+'?'+(choice.issues.length?' Please review these concerns first. '+choice.issues.join(', ')+'.':''))) onApply(choice.plan);}}>Apply to current plan</button>
        </div>
      </>}
    </section>
    {choice.valid && <><Annual {...{current,choice,couple,real,selectedYear,onSelectYear,onYear,homeSale,events}}/><MatchedTest key={choice.name} current={current} choice={choice}/></>}
  </>;
}

function RothGuide({onSettings,onPage,hasFunds}) {
  return <div className="rx-guide">
    <h3>Would paying some tax now help later?</h3>
    <p>A <strong>Roth conversion</strong> moves money from a traditional IRA or pre-tax workplace plan into a Roth account. You generally owe income tax on the untaxed amount this year. Qualified Roth withdrawals later are tax-free.</p>
    <p>You might have a lower tax rate between retirement and the start of Social Security or required withdrawals. Converting in those years could reduce later taxes. It can also use up cash or raise Medicare premiums. This tool lets you compare both outcomes before deciding.</p>
    <div className="rx-example"><strong>Example</strong> · Moving $10,000 of pre-tax money at a flat 12% would add about $1,200 in federal tax that year. Your actual cost depends on your other income, deductions and benefits.</div>
    <details>
      <summary>Quick guide · How to read your first comparison</summary>
      <ol>
        <li><strong>Start with “No conversions.”</strong> Compare it with “Open plan,” which uses your current settings. If the numbers match, you may already have a plan without conversions.</li>
        <li><strong>Try the 12% option.</strong> A 12% strategy tries to fill the 12% federal bracket. It does not convert 12% of your portfolio. Select the row to compare annual taxes and balances.</li>
        <li><strong>Check the tradeoff.</strong> Could you still cover your expenses and keep your cash reserve? Compare the estimated after-tax portfolio values and required minimum distributions (RMDs). A smaller pre-tax balance can mean smaller required withdrawals.</li>
        <li><strong>Change the assumptions.</strong> The remaining tax rate estimates what you might owe on deferred balances left at the end. It does not set the tax rate for conversions. Reserve protection excludes strategies that draw down your protected cash more than the no-conversion test.</li>
        <li><strong>Save a copy.</strong> Save a separate plan to preserve your original. Applying a schedule changes only the planner. It never transfers money.</li>
      </ol>
      <p>Optional reading · <a href="https://www.irs.gov/publications/p590a" target="_blank" rel="noreferrer">IRS conversions</a> · <a href="https://www.irs.gov/publications/p590b" target="_blank" rel="noreferrer">Roth withdrawals</a> · <a href="https://www.ssa.gov/benefits/medicare/medicare-premiums.html" target="_blank" rel="noreferrer">Medicare premiums</a></p>
    </details>
    {!hasFunds && <p>Your plan shows no pre-tax retirement balances yet. Check your balances and future contributions before comparing schedules.</p>}
    <div className="rx-guide-links">
      <button type="button" onClick={onSettings}>Open Roth settings →</button>
      <button type="button" onClick={()=>onPage('savings')}>Review balances and contributions →</button>
    </div>
  </div>;
}

export function RothExplorer({inputs,results,real,onApply,onSave,onPage,onSettings,selectedYear,onSelectYear,onYear}) {
  const owners = ownersFor(inputs);
  const schedules = owners.map(o=>(o==='individual' ? inputs : inputs.couple[o]).rothSchedule);
  const active = schedules.find(s=>s?.amounts);
  const [rate,setRate] = useState(taxRates.includes(active?.rate) ? active.rate : 22);
  const [protect,setProtect] = useState(active?.protect !== false);
  const [goal,onGoal] = useState('wealth');
  const [draft,setDraft] = useState(null);
  const custom = draft?.inputs === inputs ? draft.schedule : null;
  const [report,setReport] = useState(null);
  const ready = results.summary.calculationValid && results.yearlyData.length>0;
  const request = useMemo(()=>({inputs,options:{rate,protect,real,custom}}),[inputs,rate,protect,real,custom]);
  useEffect(()=>{
    if (!ready) return;
    let worker;
    try {
      worker=createWorker();
      worker.onmessage=({data})=>{setReport({...data,request});worker.terminate();};
      worker.onerror=()=>{setReport({request,error:fail});worker.terminate();};
      worker.postMessage(request);
    } catch {setReport({request,error:fail});}
    return ()=>worker?.terminate();
  },[request,ready]);
  const display = getDisplayInputs(inputs);
  const years = scheduleYears(inputs);
  const initial = Object.fromEntries(owners.map((o,i)=>[o,schedules[i]?.amounts]));
  return <div className="rx-view print:hidden">
    <RothGuide onSettings={onSettings} onPage={onPage} hasFunds={display.balance401k+display.balanceTradIra>0}/>
    <h3>Compare conversion schedules</h3>
    <p>Try different amounts and dates. Save a copy to keep your current plan as it is.</p>
    {!ready ? <p className="rx-caution">Check your plan details before testing conversions.</p> : <>
      <div className="rx-controls rx-assumptions">
        <label>Estimated tax rate on remaining pre-tax balances <select value={rate} onChange={e=>setRate(Number(e.target.value))}>
          {taxRates.map(r=><option key={r} value={r}>{r}%</option>)}
        </select></label>
        <label><input type="checkbox" checked={protect} onChange={e=>setProtect(e.target.checked)}/> Protect the cash reserve</label>
      </div>
      {results.summary.modelNotices?.length>0 && <p className="rx-caution">Before choosing a schedule, review the financial notes in your Summary. They may affect these results.</p>}
      {display.retirementShockRate!=null && <p>This comparison includes the market drop you set for your first year of retirement.</p>}
      {active && <p>You’ll see your current yearly targets below. Clear them in Roth settings to use your manual amounts again.</p>}
      <CustomSchedule key={JSON.stringify([years,initial])} years={years} results={results} owners={owners} schedule={custom || initial} onTest={schedule=>setDraft({inputs,schedule})}/>
      {report?.request !== request ? <p role="status" data-roth-loading>Calculating conversion schedules…</p> :
        report.error ? <p role="alert">{report.error}</p> :
          <Comparison homeSale={homeSaleFor(inputs,results,real)} events={inheritancesFor(inputs,results,real)} choices={report.choices} {...{goal,onGoal,custom,real,onApply,onSave,selectedYear,onSelectYear,onYear}}/>}
    </>}
  </div>;
}

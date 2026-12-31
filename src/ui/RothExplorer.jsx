import { confirmAction } from './confirmAction.js';
import { ProjectionBlocker } from './ProjectionNotices.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from './ChartTooltip.jsx';
import { MoneyYearPanel } from './MoneyYearPanel.jsx';
import { fieldMoneyRole, moneyRole } from './moneyRoles.js';
import { homeSaleFor } from './homeSale.js';
import { SaleNotice, SaleAmount } from './HomeSale.jsx';
import { selectedYearLine, saleMarker, inheritanceMarkers } from './saleMarker.jsx';
import { InheritanceNotice } from './InheritanceNotice.jsx';
import { inheritancesFor } from './inheritance.js';
import { yearLabel, yearTick } from './yearLabels.js';
import { RothSideBySide } from './RothSideBySide.jsx';
import { fmtMoneyFull, getDisplayInputs } from '../finance/engine.js';
import { rateLabel } from './useSpendingSearch.js';
import { goals, leadYear, ownersFor, rankRoth, scheduleYears } from './rothAnalysis.js';
import {RothStart} from './RothStart.jsx';
import {editAccountsTitle} from './accountSections.js';
import {RothAmountEditor} from './RothAmountEditor.jsx';
import {RothYearSchedule} from './RothYearSchedule.jsx';
import {RothFundingReview} from './RothFundingReview.jsx';
import {confirmSchedule, hasRothConversionFunds, reviewConcerns, scheduleLabel, visibleOptions} from './rothOptions.js';
import {scrollToWorkspaceElement} from './revealSection.js';
import './RothExplorer.css';

const money = value => Number.isFinite(value) ? fmtMoneyFull(value) : '—';
const compact = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1});
const delta = value => Math.round(Math.abs(value)) ? money(Math.abs(value))+(value>0?' higher':' lower') : 'Same amount';
const annualRole = (measure,value) => fieldMoneyRole(measure==='primary' || measure==='spouse' ? 'conversion' : measure,value);
const charts = {conversion:'Moved to Roth IRA',tax:'Income tax and penalties',medical:'Healthcare',surcharge:'Medicare surcharges',
  subsidy:'Marketplace premium assistance',rmd:'Required withdrawals',deferred:'Tax-deferred balances',roth:'Roth account balances',wealth:'Estimated after-tax portfolio value',unpaid:'Amount still needed for expenses'};
const createWorker = () => new Worker(new URL('./rothExplorer.worker.js',import.meta.url),{type:'module'});
const fail = 'We couldn’t finish comparing these schedules. Check your assumptions and try again.';
const taxRates = [0,10,12,15,20,22,24,28,30,32,35,37,40];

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
    <button type="button" className="text-action" onClick={()=>{setReport({}); setStart(running?0:start+1);}}>
      {running?'Cancel test':report.scores?'Run again':'Run 500 matched simulations'}</button>
    <div role="status">
      {running ? <progress aria-label="Matched tests" value={report.done||0} max={500}/> : null}
      {report.error && <p>{report.error}</p>}
      {report.scores && <p>{current.label} <strong>{rateLabel(report.scores[0])}</strong>, {choice.label} <strong>{rateLabel(report.scores[1])}</strong>.
        {report.scores.some(s=>s.unresolved>0) && ' A range means some tests couldn’t finish.'} Different investment returns could change these results.</p>}
    </div>
  </section>;
}

function Annual({current,choice,couple,real,selectedYear,onSelectYear,onYear,homeSale,events}) {
  const [measure,setMeasure] = useState('conversion');
  const baseline=current.name==='Open plan'?'Current plan':'No conversions';
  const compared=current.name==='Open plan'?'your current plan':'the plan without conversions';
  const sale=measure==='wealth' ? homeSale : null;
  const deposits=measure==='wealth' ? events : [];
  const gifts=inheritanceMarkers(deposits);
  const data = choice.series.map((row,i)=>({year:row.year, age:row.age, spouseAge:row.spouseAge,
    now:current.series[i][measure], proposed:row[measure]}));
  const year = leadYear(current,choice);
  const selected=data.find(r=>r.year===selectedYear) || data[0];
  const columns = couple ? {...charts,primary:(current.plan.couple?.primary.name||'Primary')+' conversion',spouse:(current.plan.couple?.spouse.name||'Spouse')+' conversion'} : charts;
  return <section data-jump="roth-years">
    <div className="rx-controls">
      <h4>Year by year</h4>
      <label>Show <select value={measure} onChange={event=>setMeasure(event.target.value)}>
        {Object.entries(columns).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
    </div>
    {measure==='deferred' && <p>This chart shows the year-end balances of pre-tax workplace plans and traditional IRAs.</p>}
    <p><span className="rx-open">━━ {baseline}</span>, <strong className="rx-proposal">– – {choice.label}</strong></p>
    <MoneyYearPanel title={columns[measure]} rows={data} year={selected.year} pick={onSelectYear} real={real}
      legend={<><SaleNotice sale={sale} onSelect={onSelectYear}/><InheritanceNotice deposit={deposits} onSelect={onSelectYear}/></>}
      fields={[[baseline,money(selected.now),annualRole(measure,selected.now)],
        [choice.label,money(selected.proposed),annualRole(measure,selected.proposed)],['Difference from '+compared,delta(selected.proposed-selected.now)]]}
      onYear={year=>onYear(year,'taxes')} link={'Current plan taxes in '+yearLabel(selected.year,current.series)}>
    <div className="rx-chart">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={data} margin={{top:10+gifts.space,right:24,left:0,bottom:0}} accessibilityLayer aria-label={columns[measure]+' by year'}
          onClick={point=>{if (point?.activeLabel!=null) onSelectYear(Number(point.activeLabel));}}>
          <CartesianGrid vertical={false} stroke="var(--line-soft)"/>
          <XAxis dataKey="year" tickFormatter={year=>yearTick(year,data)} interval="preserveStartEnd" minTickGap={22} tick={{fontSize:12,fill:'var(--ink-muted)'}}/>
          <YAxis width={64} tickFormatter={v=>compact.format(v)} tick={{fontSize:12,fill:'var(--ink-muted)'}}/>
          <Tooltip content={<ChartTooltip lines deposits={deposits} sales={[sale]}/>} formatter={money} labelFormatter={year=>yearLabel(year,data)+', '+(real?'today’s dollars':'future dollars')} isAnimationActive={false}/>
          <Line dataKey="now" name={baseline} stroke="var(--chart-savings)" dot={data.length===1} strokeWidth={2.5} isAnimationActive={false}/>
          <Line dataKey="proposed" name={choice.label} stroke="var(--chart-comparison)" strokeDasharray="6 4" dot={data.length===1} strokeWidth={2.5} isAnimationActive={false}/>
          {selectedYearLine(selected.year)}
          {saleMarker(sale)}
            {gifts.lines}
        </LineChart>
      </ResponsiveContainer>
    </div>
    </MoneyYearPanel>
    <p>{year ? 'Starting in '+yearLabel(year,data)+', this schedule could leave you with a higher estimated after-tax portfolio value than '+compared+' every year.' : 'This schedule doesn’t consistently leave you with a higher estimated after-tax portfolio value than '+compared+' through the final year.'}</p>
    <details><summary>Annual figures and projected conversions</summary>
      <div className="rx-scroll rx-years" tabIndex={0} role="region" aria-label="Annual conversion comparison">
        <table><thead><tr><th>Year</th><th>{baseline}<br/>{columns[measure]}</th><th>Selected<br/>{columns[measure]}</th>
          <th>Compared with {compared}</th><th>{charts.conversion}</th>{couple && <><th>Primary</th><th>Spouse</th></>}</tr></thead>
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

function RothResults({choices,goal,onGoal,real,onApply,onSave,onYear,homeSale,events,step,selection,select,
  onAssumptions,onReview,onBack,onEdit,year,pickYear,missingBudget,rate,noFunds,onPage}) {
  const options=useRef(null);
  const [limits,setLimits] = useState(null);
  const [failure,setFailure] = useState('');
  const current = choices[0];
  const spending = goal==='spending';
  const loading = spending && !missingBudget && !limits?.complete && !failure;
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
  const best = !missingBudget && !loading && !failure && rankRoth(choices,goal,limits);
  const picker=useRef(null);
  const custom=choices.find(c=>c.name==='Custom schedule');
  const selected=choices.find(c=>c.name===selection);
  const choice=step==='current' ? current : selected || best ||
    choices.find((c,i)=>i && c.valid && c.conversion!==current.conversion) || current;
  // An existing schedule needs a baseline of its own. All proposals use the
  // open plan so their differences include any conversions already planned.
  const baseline=choice===current ? choices.find(c=>c.name==='No conversions') : current;
  const couple=current.plan.mode==='couple';
  const limitText=c=>{
    const l=limits?.[c.name];
    if (!l) return loading && c.valid?'Checking…':'Unavailable';
    return l.amount==null?'Unavailable':money(l.amount)+(l.status==='capped'?'+':l.unresolved?' (partial)':'');
  };
  const metric=c=>!c.valid?'Unavailable':spending?limitText(c):money(c[goal]);
  const goalText={
    wealth:'Estimated after-tax portfolio value in '+yearLabel(current.series.at(-1).year,current.series),
    tax:'Total projected income tax and penalties',medical:'Healthcare costs',rmd:'Total required withdrawals',
    surcharge:'Total Medicare surcharges',subsidy:'Total Marketplace premium assistance',spending:'Estimated annual spending limit',
  }[goal];
  const warning=choice.issues.length ? <p role="status" className="notice" data-level={choice.unpaid>0?'problem':'warning'}>{reviewConcerns(choice)}
    {choice.unpaid>0 && <> <span data-money="gap">{money(choice.unpaid)}</span> still needed for expenses over the full plan.</>}</p> : null;
  const chosenYear=year ?? choice.series.find(row=>row.conversion>0)?.year ?? current.series.find(row=>row.conversion>0)?.year;
  if(step==='review') {
    if(!selected?.valid) return <p role="alert" className="notice" data-level="warning">
      This preview is out of date. Compare schedules again before saving or applying one.{' '}
      <button type="button" className="text-action" onClick={onBack}>Compare again</button>
    </p>;
    const actions=<>
      {choice!==current && <button type="button" className="primary-action" onClick={async()=>{
        if(await confirmAction(confirmSchedule(current,choice),'Apply to current plan')) onApply(choice.plan,choice.label);
      }}>Apply to current plan</button>}
      <button type="button" className="secondary-action rx-outline" onClick={()=>onSave(choice.plan,'Roth: '+choice.label)}>Save a separate plan</button>
    </>;
    return <>
      {warning}
      <RothFundingReview current={baseline} {...{choice,real,actions,onBack}} year={chosenYear} onYear={pickYear}
        onEdit={()=>onEdit(choice.plan,chosenYear,choice.label)}/>
    </>;
  }
  const entries=visibleOptions(choices,choice,best);
  return <>
    <div className="rx-results" ref={picker} tabIndex={-1}>
      <div className="rx-controls">
        <h3>{goalText}</h3>
        <button type="button" className="text-action" onClick={()=>{options.current.open=true;reveal(options.current.querySelector('summary'));}}>See all schedules</button>
      </div>
      <p>{spending||real?'Today’s':'Future'} dollars, {spending?'yearly limit':goal==='wealth'?'end of plan':'full plan'}
        {goal==='wealth' && <>. Assumes {rate}% tax on the untaxed portion of remaining pre-tax balances</>}</p>
      <div className="rx-choices" role="radiogroup" aria-label="Roth conversion schedules">
        {entries.map(c=><label key={c.name}><input type="radio" name="roth-schedule" checked={c===choice} onChange={()=>select(c.name)}/>
          <span>{c.label}{best===c && c!==current && <b className="rx-match">Best match</b>}</span><strong>{metric(c)}</strong>
          {c.valid && <small>{charts.conversion}: {money(c.conversion)}
            {c.unpaid>0 && <span>Expenses still unpaid: {money(c.unpaid)}</span>}
          </small>}
        </label>)}
      </div>
      <p role="status" className="rx-result-text">{loading ? 'Checking spending limits. This can take a minute.' : failure || (noFunds ?
        <>Every schedule shows $0 moved to Roth. Your plan has no projected pre-tax workplace or traditional IRA balance to convert.{' '}
          <button type="button" className="text-action" onClick={()=>onPage('savings')}>{editAccountsTitle}</button></> : missingBudget ?
        'Enter your everyday retirement spending to see which schedules could cover your costs.' :
        !best ? 'No schedule passed all the checks for this goal. Review the concerns before choosing a schedule.' :
        best===current ? 'None of the schedules that passed the checks improved on your current plan for this goal.' :
        <>Best match among the schedules tested for “{goals[goal]}”: <strong>{best.label}</strong>.
          {choice!==best && <> <button type="button" className="text-action" onClick={()=>select(best.name)}>Select best match</button></>}</>)}</p>
      <div className="rx-controls">
        <label>Schedule to review <select value={choice.name} onChange={event=>select(event.target.value)}>
          {choices.map(c=><option key={c.name} value={c.name}>{c.label}</option>)}
        </select></label>
        {loading && <button className="text-action" onClick={()=>onGoal('wealth')}>Stop spending search</button>}
        {custom && choice!==custom && <button className="text-action" onClick={()=>select(custom.name)}>Return to your amounts</button>}
      </div>
      {spending && <p>Annual spending is tested in $500 steps up to $250,000 in today’s dollars, with healthcare counted separately. A “+” means we reached the test limit. Partial results are excluded from the ranking.</p>}
      {warning}
    </div>
    {choice.valid && <>
      <RothYearSchedule current={baseline} {...{choice,real,onAssumptions}} year={chosenYear} onYear={pickYear}/>
      <div className="rx-actions rx-next">
        <button type="button" className="primary-action" aria-describedby="roth-next-step"
          onClick={()=>onReview(choice.name,chosenYear)}>See how I’d pay the tax</button>
        <button type="button" className="secondary-action rx-outline" onClick={()=>onEdit(choice.plan,chosenYear,choice.label)}>Edit yearly amounts</button>
        <span id="roth-next-step">The next screen shows which accounts would cover the cost.{' '}
          {choice===current ? 'Your plan already uses this schedule.' : <>Choose <strong>Apply to current plan</strong> there to use these amounts.</>}
        </span>
      </div>
      {choice!==current && <details className="rx-details"><summary>Compare totals for the full plan</summary>
        <RothSideBySide current={current} choice={choice} real={real}/>
      </details>}
    </>}
    <details className="rx-all" ref={options}>
    <summary>See all schedules and checks ({choices.length})</summary>
    <div className="rx-scroll" tabIndex={0} role="region" aria-label="Roth strategy results">
      <table><thead><tr><th>Strategy</th>{spending && <th>Spending limit</th>}<th>{charts.conversion}</th><th>Estimated after-tax portfolio value</th><th>Tax</th><th>Health costs</th><th>Required withdrawals</th><th>Medicare surcharges</th><th>Marketplace premium assistance</th><th>Checks</th></tr></thead>
        <tbody>{choices.map(c=><tr key={c.name} className={c===choice?'rx-selected':''}>
          <th scope="row"><button className="text-action" type="button" aria-pressed={c===choice} onClick={()=>{select(c.name);options.current.open=false;reveal(picker.current);}}>{c.label}</button></th>
          {spending && <td>{limitText(c)}</td>}
          {['conversion','wealth','tax','medical','rmd','surcharge','subsidy'].map(key=>
            <td key={key} data-money={c.valid ? fieldMoneyRole(key,c[key]) : undefined}>{c.valid?money(c[key]):'—'}</td>)}
          <td>{reviewConcerns(c) || 'Clear'}</td>
        </tr>)}</tbody>
      </table>
    </div>
    </details>
    <details className="rx-method"><summary>How strategies and checks work</summary>
      <p>The 12%, 22% and 24% options refer to federal income tax brackets. The idea is to convert enough to reach the top of that bracket. How much you can convert depends on your balance and required withdrawals. {couple ? 'We split the household target equally among retired account owners. The $25,000 options test converting that much each year before the person named starts Social Security.' : 'If you see a Marketplace or Medicare option, it aims to keep income below the estimated threshold.'}</p>
      <p>Tax includes your working years and estimated penalties. Payroll taxes are separate. Health costs already reflect estimated Marketplace premium assistance and Medicare surcharges. Required withdrawals here exclude inherited accounts. To estimate after-tax portfolio value, we apply your chosen rate to the untaxed portion of your remaining tax-deferred balances.</p>
      <p>We leave a strategy out of the ranking if we can’t finish the calculation or it misses a tax or income target. We also leave it out if it requires deeper spending cuts or uses more protected cash than “No conversions.” If two strategies tie, the one with a higher estimated after-tax portfolio value at the end comes first. Applying a schedule fixes the amounts, so check them again if your plan changes.</p>
    </details>
    {choice.valid && <details className="rx-details rx-charts"><summary>Yearly charts and market tests</summary>
      <Annual current={baseline} {...{choice,couple,real,onYear,homeSale,events}} selectedYear={chosenYear} onSelectYear={pickYear}/>
      {!missingBudget && <MatchedTest key={choice.name} current={baseline} choice={choice}/>}
    </details>}
  </>;
}

function reveal(element) {
  element.focus({preventScroll:true});
  scrollToWorkspaceElement(element);
}

export function RothExplorer({inputs,results,real,onApply,onSave,onPage,onSettings,onYear,onSetting,onGo,step='start',owner,onStep,initialYear,missingBudget,saveAction,onFinish,reviewRequest,pendingRef}) {
  const comparing=['compare','current','review'].includes(step);
  const assumptions=useRef(null);
  const [editor,setEditor]=useState(null);
  const [selection,setSelection]=useState('');
  const [review,setReview]=useState(null);
  const [year,pickYear]=useState(null);
  const [applied,setApplied]=useState(null);
  const owners = ownersFor(inputs);
  const schedules = owners.map(o=>(o==='individual' ? inputs : inputs.couple[o]).rothSchedule);
  const active = schedules.find(s=>s?.amounts);
  const [rate,setRate] = useState(taxRates.includes(active?.rate) ? active.rate : 22);
  const [protect,setProtect] = useState(active?.protect !== false);
  const [goal,setGoal] = useState('wealth');
  const [draft,setDraft] = useState(null);
  const custom = draft?.inputs === inputs ? draft.schedule : null;
  const [report,setReport] = useState(null);
  const ready = results.summary.calculationValid && results.yearlyData.length>0;
  const request = useMemo(()=>({inputs,options:{rate,protect,real,custom}}),[inputs,rate,protect,real,custom]);
  useEffect(()=>{
    if (!ready || !comparing) return;
    let worker;
    try {
      worker=createWorker();
      worker.onmessage=({data})=>{setReport({...data,choices:data.choices?.map(c=>({...c,label:scheduleLabel(c)})),request});worker.terminate();};
      worker.onerror=()=>{setReport({request,error:fail});worker.terminate();};
      worker.postMessage(request);
    } catch {setReport({request,error:fail});}
    return ()=>worker?.terminate();
  },[request,ready,comparing]);
  const [previous,setPrevious]=useState(inputs);
  const showEditor=step==='edit';
  if(previous!==inputs) {
    setPrevious(inputs);
    setSelection('');
    setReview(null);
    setDraft(null);
    setEditor(showEditor ? {plan:inputs,year:initialYear,version:(editor?.version||0)+1} : null);
    pickYear(null);
    setRate(taxRates.includes(active?.rate)?active.rate:22);
    setProtect(active?.protect!==false);
  } else if(showEditor && !editor) {
    setEditor({plan:inputs,year:initialYear,version:1});
  }
  const years=scheduleYears(inputs);
  const display=getDisplayInputs(inputs);
  const choose=(name,date)=>{
    setSelection(name);
    pickYear(date);
  };
  const finish=()=>{
    choose('');
    setEditor(null);
    setDraft(null);
    setReview(null);
    onFinish();
  };
  const begin=(name='',date)=>{
    choose(name,date);
    onStep('compare',owner);
  };
  const edit=(plan,date,label)=>{
    setEditor(prior=>({plan,year:date,label,version:(prior?.version||0)+1}));
    onStep('edit',owner);
  };
  // Switching dollar units re-runs the worker but does not change a proposal.
  const reviewed=review && review.custom===custom && review.rate===rate && review.protect===protect;
  const openAssumptions=()=>{
    assumptions.current.open=true;
    reveal(assumptions.current.querySelector('summary'));
  };
  return <div className="rx-view print:hidden" data-page-view={step}>
    {applied && schedules.every((s,i)=>s===applied.schedules[i]) && !comparing && !showEditor &&
      <p role="status" className="notice rx-outcome">Your plan now uses <strong>{applied.label}</strong>.{' '}
        {saveAction && <>Choose <strong>{saveAction}</strong> above to keep it. </>}No money moved.</p>}
    {!ready && <div className="notice" data-level="warning"><ProjectionBlocker {...{inputs,results,onSetting,onGo,onYear}}>We need a projection before we can test Roth conversions.</ProjectionBlocker></div>}
    {ready && comparing && !years.length && <p className="notice" data-level="warning">Your projection ends before retirement. <button className="text-action" onClick={()=>onPage('basics')}>Review ages</button></p>}
    {editor && !showEditor && !comparing && <button type="button" className="text-action"
      onClick={()=>onStep('edit',owner)}>Resume yearly amounts</button>}
    {!showEditor && !comparing && <RothStart {...{inputs,results,onPage,ready,real,missingBudget}}
      onCurrent={()=>begin('Open plan')} onEdit={()=>editor ? onStep('edit',owner) : edit(inputs,initialYear)}
      onCompare={()=>begin()}/>}
    {ready && (showEditor || editor) && <div hidden={!showEditor}>
      {editor?.label && <div className="rx-controls rx-preview">
        <span>Starting schedule: {editor.label}</span>
        <button type="button" className="text-action" onClick={()=>{
          setEditor({plan:inputs,year:editor.year,version:editor.version+1});
          setDraft(null);
        }}>Start over from my current plan</button>
      </div>}
      <RothAmountEditor key={editor?.version||0} {...{inputs,results,owner,reviewRequest,pendingRef}}
        initial={editor?.plan || inputs} year={editor?.year ?? initialYear}
        onBack={finish} onCompare={()=>begin()} onTest={(schedule,date)=>{
          setDraft({inputs,schedule});
          begin('Custom schedule',date);
        }}/>
    </div>}
    {comparing && ready && years.length>0 && <>
      <div className="rx-controls rx-preview">
        <span>Preview only, in {real?'today’s':'future'} dollars</span>
        {editor && step==='compare' && <button className="text-action" type="button" onClick={()=>onStep('edit',owner)}>Return to my draft</button>}
        <button className="text-action" type="button" onClick={finish}>Back to Roth options</button>
      </div>
      {display.retirementShockRate!=null && <p>This comparison includes the market drop you set for your first year of retirement.</p>}
      {report?.request !== request ? <p role="status" data-roth-loading>Calculating conversion schedules…</p> :
        report.error ? <p role="alert" className="notice" data-level="warning">{report.error} <button className="text-action" onClick={finish}>Return to Roth options</button></p> :
        <RothResults choices={report.choices} {...{goal,real,onSave,onYear,step,pickYear,missingBudget,rate,onPage}}
          noFunds={!hasRothConversionFunds(display,results) && report.choices.every(c=>c.valid && c.conversion===0)}
          selection={step==='review' ? (reviewed ? review.name : '') : selection}
          year={step==='current'?year??initialYear:year}
          homeSale={homeSaleFor(inputs,results,real)} events={inheritancesFor(inputs,results,real)}
          select={(name)=>{choose(name);if(step==='current') onStep('compare',owner);}}
          onApply={(plan,label)=>{
            setApplied({label,schedules:owners.map(o=>(o==='individual'?plan:plan.couple[o]).rothSchedule)});
            onApply(plan);
            finish();
          }}
          onGoal={value=>{setGoal(value);choose('');}}
          onAssumptions={openAssumptions} onReview={(name,date)=>{choose(name,date);setReview({name,custom,rate,protect});onStep('review',owner);}}
          onEdit={edit} onBack={()=>onStep('compare',owner)}/>}
    </>}
    {!showEditor && step!=='review' && <details className="rx-assumptions" ref={assumptions}>
      <summary>Review tax and cash reserve assumptions</summary>
      <div className="rx-controls">
        <label>Compare by <select value={goal} onChange={e=>{choose('');setGoal(e.target.value);}}>
          {Object.entries(goals).map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </select></label>
        <label>Tax rate on remaining pre-tax balances <select value={rate} onChange={e=>setRate(Number(e.target.value))}>
          {taxRates.map(r=><option key={r} value={r}>{r}%</option>)}
        </select></label>
        <label><input type="checkbox" checked={protect} onChange={e=>setProtect(e.target.checked)}/> Protect the cash reserve</label>
      </div>
      <p>This rate estimates tax on remaining pre-tax balances at the end of your plan. Your projected income determines the tax on each conversion. Reserve protection excludes schedules that use additional protected cash compared with no conversions.</p>
      <button className="text-action" onClick={()=>onSetting({owner:inputs.mode==='couple'?'shared':'individual',fields:['useAcaSubsidyEstimate']})}>Review Marketplace premium assistance</button>
    </details>}
    {!showEditor && step!=='review' && <div className="rx-guide">
      <details>
        <summary>Quick guide: how to read a Roth comparison</summary>
        <p>A conversion moves money into a Roth IRA. The untaxed portion generally counts as income in the conversion year. Qualified withdrawals later are tax-free.</p>
        <p>Lower income between retirement and Social Security can leave room in a lower tax bracket. For example, if $10,000 fits entirely in the 12% bracket, federal income tax could rise by $1,200 before other effects. The percentage is a tax rate.</p>
        <p>Check your Marketplace premium assistance and later Medicare premiums. Review the schedule to see which withdrawals could increase, whether you use protected cash and whether you can still cover expenses.</p>
        <p>Before making a real transfer, check IRA contributions you’ve already paid tax on, early withdrawal rules, state taxes and your provider’s deadlines. Each conversion has a separate five-year period for possible early withdrawal penalties. A completed Roth conversion generally can’t be reversed.</p>
        <p>Optional reading: <a href="https://www.irs.gov/publications/p590a" target="_blank" rel="noreferrer">IRS conversions</a>, <a href="https://www.irs.gov/publications/p590b" target="_blank" rel="noreferrer">Roth withdrawals</a>, <a href="https://www.ssa.gov/benefits/medicare/medicare-premiums.html" target="_blank" rel="noreferrer">Medicare premiums</a></p>
      </details>
      <div className="rx-actions">
        <button type="button" className="text-action" onClick={onSettings}>Open Roth conversion settings</button>
        <button type="button" className="text-action" onClick={()=>onPage('savings')}>{editAccountsTitle}</button>
      </div>
    </div>}
  </div>;
}

import { confirmAction } from './confirmAction.js';
import { yearLabel } from './yearLabels.js';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { OptionChart } from './OptionChart.jsx';
import { homeSaleFor } from './homeSale.js';
import { comparisonInheritances } from './inheritance.js';
import { SaleAmount } from './HomeSale.jsx';
import { fmtMoneyFull, getDisplayInputs, simulatePlan } from '../finance/engine.js';
import { decisionLimits, decisionMetrics } from '../finance/decisionSearch.js';
import { hasRetirementSpending } from './planStories.js';
import { decisionNotes, decisionOwners, ownerName, scenarioIdeas } from './decisionModel.js';
import { ProjectionBlocker, ProjectionNotices } from './ProjectionNotices.jsx';
import { PageTabs, TabPanel } from './PageTabs.jsx';
import { Fold } from './SectionRow.jsx';
import './DecisionCenter.css';

const modes={review:'Your priorities',optimize:'Find the smallest changes',ideas:'Scenario ideas'};
const money=value=>value<0?'−'+fmtMoneyFull(-value):fmtMoneyFull(value);
const who=(plan,owner)=>owner==='individual'?plan:plan.couple[owner];
function changeTitle(row,owner) {
  if (row.title) return row.title;
  const p=who(row.plan,owner);
  return [row.delay && 'Retire at '+p.retirementAge,row.claim && 'Claim at '+p.ssAge,
    row.cut && money(row.cut)+' less per month'].filter(Boolean).join(', ');
}

function Path({inputs,results,choice,real,onYear}) {
  const trial=useMemo(()=>simulatePlan(choice.plan),[choice]);
  const rows=results.yearlyData;
  const sale=homeSaleFor(inputs,results,real);
  const factor=real?1+getDisplayInputs(inputs).inflation:1;
  const notes=trial.summary.modelNotices.filter(note=>!results.summary.modelNotices.includes(note));
  const chart=rows.map((r,i)=>({year:r.year,age:r.age,open:r.total/factor**(i+1),trial:trial.yearlyData[i].total/factor**(i+1)}));
  return <div className="dc-path">
    <OptionChart title="Year-end portfolio value" real={real} rows={chart} source={trial} onYear={onYear}
      sales={sale?[sale]:[]}
      deposits={comparisonInheritances([{plan:'Current plan',inputs,results},{plan:'Selected change',inputs:choice.plan,results:trial}],real)}
      initialYear={choice.firstGap} series={[['open','Current plan'],['trial','Selected change']]}
      road={{missingBudget:!hasRetirementSpending(choice.plan,trial),events:[
        {year:choice.firstGap,type:'shortfall',label:'First shortfall'}]}}
      details={row=><p>{difference(row.trial-row.open,'portfolio value')}</p>}/>
    <Fold title="Annual balances and projection notes" value={chart.length+(chart.length===1?' year':' years')}
      detail={notes.length>0 && notes.length+(notes.length===1?' note':' notes')+' on this change'}>
      {notes.map(note=><p key={note}><strong>Preview only. </strong>{note}</p>)}
      <div className="dc-scroll" tabIndex={0} role="region" aria-label="Annual balances">
        <table><thead><tr><th>Year</th><th>Current plan</th><th>Selected change</th></tr></thead>
          <tbody>{chart.map(r=><tr key={r.year}><th>{yearLabel(r.year,trial)}{sale?.year===r.year && <SaleAmount sale={sale}/>}</th><td>{money(r.open)}</td><td>{money(r.trial)}</td></tr>)}</tbody>
        </table>
      </div>
    </Fold>
  </div>;
}

function Comparison({report,options,onApply,onSave,budgetPending,...props}) {
  const {baseline,choices,invalid,tested}=report;
  const basis=useId();
  const [selected,select]=useState(0);
  const choice=choices[selected];
  const title=row=>changeTitle(row,options?.owner);
  const target=options?.goal;
  const best=choices[0] ?? baseline;
  return <section className="dc-results">
    {options && <div role="status">
      <h3>{baseline.meets?'Your current plan already meets your goal':best.meets?'Here’s one way you could meet your goal':
        best.funded && target>0?'You could cover your bills and still end below your target':'None of the options tested could cover every bill'}</h3>
      <p>{tested.toLocaleString()} {tested===1?'option':'options'}, including your current plan.
        {target>0 && <> Your ending portfolio target is {money(target)} in today’s dollars.</>}
        {options.owner!=='individual' && ' Dates apply to '+ownerName(baseline.plan,options.owner)+'.'}
        {baseline.meets ? ' Changes are optional.' : best.meets ? ' The first alternative ranks highest for your priority.' :
          best.funded ? ' Try wider limits or a smaller target.' : ' Try widening your limits.'}</p>
    </div>}
    {!!invalid && <p role="alert" className="notice" data-level="problem">We couldn’t finish {invalid} {invalid===1?'projection':'projections'}, so we left {invalid===1?'it':'them'} out.</p>}
    {!choice ? <p>Try allowing a larger change in one of the settings to see more options.</p> :
      <div className="dc-highlight">
        <div className="dc-preview-title">
          <h3>{title(choice)}</h3>
          <div className="dc-line">
            <button className="primary-action" onClick={()=>onSave(choice.plan,title(choice))}>Save as new plan</button>
            <button className="text-action" onClick={async()=>{
              const draft=budgetPending?' Your unapplied budget draft will stay in Spending.':'';
              if (await confirmAction('Apply “'+title(choice)+'” to your current plan? Your saved copies will stay as they are.'+draft)) onApply(choice.plan);
            }}>Apply to current plan</button>
          </div>
        </div>
        <p role="status">Preview only. {choice.funded?'Bills covered.':difference(choice.unpaid-baseline.unpaid,'uncovered bills')}
          {target>0 && <> Ending portfolio value: {targetDistance(choice.ending,target)}.</>}
          {choice.firstGap && ' First shortfall in '+yearLabel(choice.firstGap,choice.plan)+'.'}</p>
        {choice.reason && <p>{choice.reason}</p>}
        <p>Compared with your current plan: {difference(choice.ending-baseline.ending,'ending portfolio value')} {difference(choice.tax-baseline.tax,'income taxes')}</p>
      </div>}
    <div className="dc-scroll" tabIndex={0} role="region" aria-label="Compare outcomes">
      <table aria-describedby={basis}><thead><tr>
        <th>Plan <span className="dc-basis" id={basis}>Today’s dollars</span></th>
        <th>Bills covered?</th><th>First shortfall</th><th>Uncovered bills</th><th>Income taxes</th><th>Ending portfolio value</th>
      </tr></thead>
        <tbody>{[baseline,...choices].map((row,i)=><tr key={i} className={row===choice?'dc-active':''}>
          <th scope="row">{i===0?'Current plan':<button className="text-action" aria-pressed={row===choice} onClick={()=>select(i-1)}>{title(row)}</button>}</th>
          <td>{row.funded?'Yes':'No'}</td><td>{row.firstGap ? yearLabel(row.firstGap,row.plan) : 'None'}</td><td>{money(row.unpaid)}</td>
          <td>{money(row.tax)}</td><td>{money(row.ending)}
            {target>0 && <span className="dc-basis">{targetDistance(row.ending,target)}</span>}
          </td>
        </tr>)}</tbody>
      </table>
    </div>
    {choice && <Path {...props} choice={choice}/>}
    <p>Income taxes include penalties. Payroll taxes are separate. We show what’s left before taxes on future withdrawals.</p>
  </section>;
}
function targetDistance(ending,target) {
  const distance=Math.abs(ending-target);
  if (!distance) return 'At target';
  return (distance<1?'Less than $1':money(distance))+(ending<target?' below target':' above target');
}
function difference(amount,label) {
  return Math.abs(amount)<.5?'No change in '+label+'.':money(Math.abs(amount))+(amount>0?' more in ':' less in ')+label+'.';
}

function SearchForm({owner,inputs,job,setJob,onSetting}) {
  const limits=decisionLimits(inputs,owner);
  const p=who(inputs,owner);
  const shared=getDisplayInputs(inputs);
  const task=useRef(null);
  useEffect(()=>()=>{task.current?.terminate();task.current=null;},[]);
  function reset() {
    task.current?.terminate();
    task.current=null;
    setJob(null);
  }
  function run(event) {
    event.preventDefault();
    reset();
    const form=new FormData(event.currentTarget);
    const options={owner,priority:form.get('priority')};
    for (const key of ['goal','delay','cut','claim']) options[key]=Number(form.get(key));
    const worker=new Worker(new URL('./decision.worker.js',import.meta.url),{type:'module'});
    task.current=worker;
    setJob({running:true,options});
    const finish=data=>{
      if (task.current!==worker) return;
      worker.terminate();
      task.current=null;
      setJob({...data,options});
    };
    worker.onmessage=({data})=>{
      if (data.report || data.error) finish(data);
      else if (task.current===worker) setJob({...data,options,running:true});
    };
    worker.onerror=()=>finish({error:'We couldn’t finish the search. Check the limits you entered and try again.'});
    worker.postMessage({inputs,options});
  }
  return <form onSubmit={run} onChange={reset}>
    <div className="dc-fields">
      <label>Target ending portfolio value (today’s dollars)<input type="number" name="goal" min="0" max="1000000000000" step="1" placeholder="No target"/></label>
      <label>Priority<select name="priority"><option value="fewest">Change the fewest settings</option><option value="spending">Protect spending first</option><option value="retirement">Protect retirement date first</option></select></label>
    </div>
    <div className="dc-fields dc-limits">
      <label>Extra years of work<input type="number" name="delay" min="0" max={limits.delay} defaultValue={Math.min(limits.delay,2)} disabled={!limits.delay} required/>
        <span>{limits.delay?'Up to '+limits.delay+' years beyond age '+p.retirementAge:'Retirement date fixed'}</span></label>
      <label>Monthly spending cut ($)<input type="number" name="cut" min="0" max={limits.cut} step="50" placeholder="No cut" disabled={!limits.cut}/>
        <span>{limits.cut?'Up to '+money(limits.cut)+' in $50 steps':'No available cut in $50 steps'}</span></label>
      <label>Social Security delay (years)<input type="number" name="claim" min="0" max={limits.claim} defaultValue={Math.min(limits.claim,2)} disabled={!limits.claim} required/>
        <span>{limits.claim?'Up to '+limits.claim+' years beyond age '+p.ssAge:'No eligible delay'}</span></label>
    </div>
    <div className="dc-line">
      <button className="primary-action" disabled={job?.running}>Find changes</button>
      {job?.running && <><span role="status">{job.total ? job.tested+' of '+job.total+' tested':'Testing combinations…'}</span>
        <button className="text-action" type="button" onClick={reset}>Cancel</button></>}
    </div>
    {shared.lifestyleBudget?.enabled && <p>We only trim optional spending, before applying age limits and changes in spending over time. Any separate amount for a surviving spouse stays the same.</p>}
    {!!limits.delay && !p.salaryIncome && !p.salaryConfirmed && <p>You haven’t confirmed a salary for the extra years of work.
      Enter yearly pay or confirm $0 if you expect no pay.{' '}
      <button type="button" className="text-action" onClick={()=>onSetting({owner,fields:['salaryIncome']})}>
        Review salary{owner!=='individual' && ' for '+ownerName(inputs,owner)}
      </button></p>}
    <Fold title="How changes are ranked" value="Your goal first, then your priority">
      <p>To meet your goal, a change needs to cover your bills and leave the amount you want in today’s dollars. We try every combination within your limits, one year or $50 at a time. Enter zero to keep a setting as it is. Past dates stay the same.</p>
      <p>If you want to protect your spending or retirement date, we look for the smallest change to that first. Next, we favor options that change fewer settings. We then add up how much of each limit you’d use and favor the lowest total. A higher ending portfolio value breaks a tie. Some options in the table improve your outlook but still fall short of covering all expenses.</p>
      <p>Extra years of work use your current pay and contribution assumptions. Your pension dates stay the same. We use the returns in your plan and leave out market swings and automatic spending cuts.</p>
    </Fold>
  </form>;
}

function Optimizer(props) {
  const owners=decisionOwners(props.inputs);
  const [owner,setOwner]=useState(owners[0]);
  const [job,setJob]=useState(null);
  return <section className="dc-optimizer">
    <h3>What would it take to cover every bill?</h3>
    <p>Enter zero to keep a setting as it is. Trying options here won’t change your plan. <DollarNote/></p>
    <div className="dc-controls">
      {owners.length>1 && <label>Whose dates can move?<select name="owner" value={owner} onChange={e=>{
        setOwner(e.target.value);
        setJob(null);
      }}>
        {owners.map(o=><option key={o} value={o}>{ownerName(props.inputs,o)}</option>)}</select></label>}
      <SearchForm key={owner} owner={owner} inputs={props.inputs} onSetting={props.onSetting} job={job} setJob={setJob}/>
    </div>
    {!job && <p className="dc-empty">Your results will appear here. Set your limits, then choose Find changes.</p>}
    {job?.error && <p role="alert" className="notice" data-level="problem">{job.error}</p>}
    {job?.report && <Comparison {...props} report={job.report} options={job.options}/>}
  </section>;
}

function DollarNote() {
  return <>The preview and table use today’s dollars. The Future dollars and Today’s dollars tabs change the chart and its annual balances.</>;
}

function Ideas(props) {
  const report=useMemo(()=>scenarioIdeas(props.inputs,props.results),[props.inputs,props.results]);
  return <section className="dc-ideas">
    <h3>What changes if you adjust one thing?</h3>
    <p>Choose one change to see what you’d gain and what you’d give up. <DollarNote/></p>
    {report && <Comparison {...props} report={report}/>}
  </section>;
}

function Center({initialMode='review',onGo,onYear,...props}) {
  const {inputs,results}=props;
  const [mode,setMode]=useState(initialMode);
  const facts=decisionMetrics(inputs,results);
  const end=results.yearlyData.at(-1)?.year;
  const notes=decisionNotes(inputs,results);
  const notices=results.summary.modelNotices;
  if (!facts) return <div className="dc-panel">
    <ProjectionBlocker {...props} onGo={onGo} onYear={onYear}>We need a projection before we can compare changes.</ProjectionBlocker></div>;
  return <div className="dc-panel">
    <PageTabs id="decisions" label="Decision tools" view={mode} tabs={Object.entries(modes)} value={mode} onChange={setMode}/>
    <TabPanel id="decisions" value={mode}>
    <div className="dc-head">
      <div><span>Current projection, today’s dollars</span>
        <h3>{facts.funded?'Your plan could cover your bills through '+yearLabel(end,results):facts.firstGap?'Your first shortfall could come in '+yearLabel(facts.firstGap,results):'You may have trouble covering all your bills'}</h3>
        <p>{facts.unpaid>0 && <>You’d need {money(facts.unpaid)} more to cover expenses across the plan. </>}You could have {money(facts.ending)} left at the end.</p>
      </div>
      <button className="text-action" onClick={()=>onYear(facts.firstGap ?? end)}>See what happens in {yearLabel(facts.firstGap ?? end,results)}</button>
    </div>
    {mode==='review' && <section>
      <h3>Where should I start?</h3>
      <p>These suggestions use your dates, income and expenses, along with the forecast you chose and any first-year market change you set. Your actual returns may differ.</p>
      {notes[0] && <div className="dc-priority">
        <strong>{notes[0].title}</strong><p>{notes[0].detail}</p>
        <button className="primary-action" onClick={()=>setMode(notes[0].target.mode)}>{notes[0].link}</button>
      </div>}
      <h3>Other decisions to review</h3>
      <ol>{notes.slice(1).map(({title,detail,link,target},i)=><li key={title}>
        <span>{i+1}</span>
        <div><b>{title}</b><p>{detail}</p></div>
        <button className="text-action" onClick={()=>target.tab||target.page?onGo({...target,tab:target.tab || 'settings'}):setMode(target.mode)}>{link}</button>
      </li>)}</ol>
    </section>}
    {mode==='optimize' && <Optimizer {...props} onYear={onYear}/>}
    {mode==='ideas' && <Ideas {...props} onYear={onYear}/>}
    <ProjectionNotices {...{inputs,results,notices,onGo,onYear}} onSetting={props.onSetting}/>
    </TabPanel>
  </div>;
}

export function DecisionCenter(props) {
  return <Center key={JSON.stringify(props.inputs)} {...props}/>;
}

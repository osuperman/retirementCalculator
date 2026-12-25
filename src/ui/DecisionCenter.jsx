import { useEffect, useMemo, useRef, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmtMoneyFull, getDisplayInputs, simulatePlan } from '../finance/engine.js';
import { decisionLimits, decisionMetrics } from '../finance/decisionSearch.js';
import { decisionNotes, decisionOwners, ownerName, scenarioIdeas } from './decisionModel.js';
import './DecisionCenter.css';

const modes={review:'Your priorities',optimize:'Find the smallest changes',ideas:'Scenario ideas'};
const money=value=>value<0?'−'+fmtMoneyFull(-value):fmtMoneyFull(value);
const compact=new Intl.NumberFormat('en-US',{notation:'compact',style:'currency',currency:'USD',maximumFractionDigits:1});
const who=(plan,owner)=>owner==='individual'?plan:plan.couple[owner];
function changeTitle(row,owner) {
  if (row.title) return row.title;
  const p=who(row.plan,owner);
  return [row.delay && 'Retire at '+p.retirementAge,row.claim && 'Claim at '+p.ssAge,
    row.cut && money(row.cut)+' less per month'].filter(Boolean).join(' · ');
}

function Path({inputs,results,choice,real}) {
  const trial=useMemo(()=>simulatePlan(choice.plan),[choice]);
  const rows=results.yearlyData;
  const factor=real?1+getDisplayInputs(inputs).inflation:1;
  const chart=rows.map((r,i)=>({year:r.year,open:r.total/factor**(i+1),trial:trial.yearlyData[i].total/factor**(i+1)}));
  return <div className="dc-path">
    <div className="dc-line"><b>Year-end savings</b><span>{real?'Today’s dollars':'Future dollars'}</span></div>
    <p><span className="dc-base">– – Open plan</span> · <strong className="dc-choice">━━ Selected change</strong></p>
    <div className="dc-plot">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={chart} margin={{left:0,right:14,bottom:0,top:10}}>
          <CartesianGrid vertical={false} stroke="#dce0eb" strokeDasharray="4 4"/>
          <XAxis dataKey="year" tickLine={false} tick={{fontSize:12}} minTickGap={22}/>
          <YAxis tickFormatter={v=>compact.format(v)} width={66} tickLine={false} axisLine={false} tick={{fontSize:12}}/>
          <Tooltip formatter={money} isAnimationActive={false}/>
          <Line type="linear" dataKey="open" name="Open plan" stroke="#536687" strokeWidth={2} strokeDasharray="5 4" isAnimationActive={false} dot={chart.length===1}/>
          <Line type="linear" dataKey="trial" name="Selected change" stroke="var(--chart-comparison)" strokeWidth={2.5} isAnimationActive={false} dot={chart.length===1}/>
        </LineChart>
      </ResponsiveContainer>
    </div>
    <details><summary>Annual balances and projection notes</summary>
      {trial.summary.modelNotices.map(note=><p key={note}>{note}</p>)}
      <div className="dc-scroll" tabIndex={0} role="region" aria-label="Annual balances">
        <table><thead><tr><th>Year</th><th>Open plan</th><th>Selected change</th></tr></thead>
          <tbody>{chart.map(r=><tr key={r.year}><th>{r.year}</th><td>{money(r.open)}</td><td>{money(r.trial)}</td></tr>)}</tbody>
        </table>
      </div>
    </details>
  </div>;
}

function Comparison({report,options,onApply,onSave,...props}) {
  const {baseline,choices,invalid,tested}=report;
  const [selected,select]=useState(0);
  const choice=choices[selected];
  const title=row=>changeTitle(row,options?.owner);
  const status=row=>row.meets ? 'Covered' : row.funded ? 'Below goal' : 'Unpaid bills';
  return <section className="dc-results">
    {options && <div role="status">
      <h3>{baseline.meets?'Your current plan already meets your goal':choices[0]?.meets?'Here’s one way you could meet your goal':'None of the changes we tried met your goal'}</h3>
      <p>{tested.toLocaleString()} combinations, including your current plan · Goal of {money(options.goal)} after covering bills.
        {options.owner!=='individual' && ' Dates apply to '+ownerName(baseline.plan,options.owner)+'.'}
        {baseline.meets ? ' Changes below are optional.' : choices[0]?.meets ? ' The first alternative ranks highest for your priority.' : ' Try wider limits or a smaller savings goal.'}</p>
    </div>}
    {!!invalid && <p role="alert">We couldn’t finish {invalid} {invalid===1?'projection':'projections'}, so we left {invalid===1?'it':'them'} out.</p>}
    <div className="dc-scroll" tabIndex={0} role="region" aria-label="Compare outcomes">
      <table><thead><tr><th>Plan</th><th>Result</th><th>First gap</th><th>Bills unpaid</th><th>Income taxes</th><th>Ending savings</th></tr></thead>
        <tbody>{[baseline,...choices].map((row,i)=><tr key={i} className={row===choice?'dc-active':''}>
          <th scope="row">{i===0?'Open plan':<button aria-pressed={row===choice} onClick={()=>select(i-1)}>{title(row)}</button>}</th>
          <td>{status(row)}</td><td>{row.firstGap ?? 'None'}</td><td>{money(row.unpaid)}</td>
          <td>{money(row.tax)}</td><td>{money(row.ending)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <p>All amounts are in today’s dollars. Income taxes include penalties. Payroll taxes are separate. We show what’s left before taxes on future withdrawals. {choices.length>0 && 'Choose an option to see how your savings change over time.'}</p>
    {!choice ? <p>Try allowing a larger change in one of the settings to see more options.</p> : <>
      <div className="dc-highlight">
        <h3>{title(choice)}</h3>
        {choice.reason && <p>{choice.reason}</p>}
        <p>{choice.funded?'This option could cover your bills.':'You could still have unpaid bills with this option.'} {difference(choice.ending-baseline.ending,'ending savings')} {difference(choice.tax-baseline.tax,'income taxes')}</p>
        <div className="dc-line">
          <button className="primary-action" onClick={()=>onSave(choice.plan,title(choice))}>Save as new plan</button>
          <button className="dc-link" onClick={()=>{
            if (window.confirm('Apply “'+title(choice)+'” to your current plan? Your saved copies will stay as they are.')) onApply(choice.plan);
          }}>Apply to current plan</button>
        </div>
      </div>
      <Path {...props} choice={choice}/>
    </>}
  </section>;
}
function difference(amount,label) {
  return Math.abs(amount)<.5?'No change in '+label+'.':money(Math.abs(amount))+(amount>0?' more in ':' less in ')+label+'.';
}

function SearchForm({owner,...props}) {
  const {inputs}=props;
  const limits=decisionLimits(inputs,owner);
  const p=who(inputs,owner);
  const shared=getDisplayInputs(inputs);
  const task=useRef(null);
  const [job,setJob]=useState(null);
  useEffect(()=>()=>task.current?.terminate(),[]);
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
  return <>
    <form onSubmit={run} onChange={reset}>
      <div className="dc-fields">
        <label>Ending savings goal ($)<input type="number" name="goal" min="0" max="1000000000000" step="1" defaultValue="0" required/></label>
        <label>Priority<select name="priority"><option value="fewest">Change the fewest settings</option><option value="spending">Protect spending first</option><option value="retirement">Protect retirement date first</option></select></label>
      </div>
      <div className="dc-fields dc-limits">
        <label>Extra years of work<input type="number" name="delay" min="0" max={limits.delay} defaultValue={Math.min(limits.delay,2)} disabled={!limits.delay} required/>
          <span>{limits.delay?'Up to '+limits.delay+' years beyond age '+p.retirementAge:'Retirement date fixed'}</span></label>
        <label>Monthly spending cut ($)<input type="number" name="cut" min="0" max={limits.cut} step="50" defaultValue={Math.min(limits.cut,500)} disabled={!limits.cut} required/>
          <span>{limits.cut?'Up to '+money(limits.cut)+' in $50 steps':'No available cut in $50 steps'}</span></label>
        <label>Social Security delay (years)<input type="number" name="claim" min="0" max={limits.claim} defaultValue={Math.min(limits.claim,2)} disabled={!limits.claim} required/>
          <span>{limits.claim?'Up to '+limits.claim+' years beyond age '+p.ssAge:'No eligible delay'}</span></label>
      </div>
      {shared.lifestyleBudget?.enabled && <p>We only trim optional spending, before applying age limits and changes in spending over time. Any separate amount for a surviving spouse stays the same.</p>}
      {!!limits.delay && !p.salaryIncome && <p>You haven’t entered a salary for the extra years of work. Check your pay and contributions before relying on this result.</p>}
      <details><summary>How changes are ranked</summary>
        <p>To meet your goal, a change needs to cover your bills and leave the amount you want in today’s dollars. We try every combination within your limits, one year or $50 at a time. Enter zero to keep a setting as it is. Past dates stay the same.</p>
        <p>If you want to protect your spending or retirement date, we look for the smallest change to that first. Next, we favor options that change fewer settings. We then add up how much of each limit you’d use and favor the lowest total. More savings at the end breaks a tie. Some options in the table improve your outlook but still leave bills unpaid.</p>
        <p>Extra years of work use your current pay and contribution assumptions. Your pension dates stay the same. We use the returns in your plan and leave out market swings and automatic spending cuts.</p>
      </details>
      <div className="dc-line">
        <button className="primary-action" disabled={job?.running}>Find changes</button>
        {job?.running && <><span role="status">{job.total ? job.tested+' of '+job.total+' tested':'Testing combinations…'}</span>
          <button className="dc-link" type="button" onClick={reset}>Cancel</button></>}
      </div>
    </form>
    {job?.error && <p role="alert">{job.error}</p>}
    {job?.report && <Comparison {...props} report={job.report} options={job.options}/>}
  </>;
}
function Optimizer(props) {
  const owners=decisionOwners(props.inputs);
  const [owner,setOwner]=useState(owners[0]);
  return <section>
    <h3>What would it take to cover every bill?</h3>
    <p>How much would you like to have left after paying your bills? Set a limit for each change you’d consider. Enter zero to keep a setting as it is. Trying options here won’t change your plan.</p>
    {owners.length>1 && <label>Whose dates can move?<select value={owner} onChange={e=>setOwner(e.target.value)}>
      {owners.map(o=><option key={o} value={o}>{ownerName(props.inputs,o)}</option>)}</select></label>}
    <SearchForm key={owner} owner={owner} {...props}/>
  </section>;
}

function Ideas(props) {
  const report=useMemo(()=>scenarioIdeas(props.inputs,props.results),[props.inputs,props.results]);
  return <section>
    <h3>What changes if you adjust one thing?</h3>
    <p>Each example changes one thing in your current plan and uses the same calculations as Summary. Choose one to see what you’d gain and what you’d give up.</p>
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
  if (!facts) return <div className="dc-panel"><h3>Check your plan details first</h3>
    <p>{results.summary.blockers?.[0]?.message || notices?.[0] || 'We couldn’t finish the estimate. Review the financial notes in Summary.'}</p>
    <button className="dc-link" onClick={()=>onGo({tab:'history'})}>Review details →</button></div>;
  return <div className="dc-panel">
    <div className="dc-head">
      <div><span>Current projection · today’s dollars</span>
        <h3>{facts.funded?'Your plan could cover your bills through '+end:facts.firstGap?'Your first shortfall could come in '+facts.firstGap:'You may have trouble covering all your bills'}</h3>
        <p>{money(facts.unpaid)} unpaid over the plan · {money(facts.ending)} left at the end</p>
      </div>
      <button onClick={()=>onYear(facts.firstGap ?? end)}>See what happens in {facts.firstGap ?? end} →</button>
    </div>
    <div className="dc-switch" role="group" aria-label="Decision tools">{Object.entries(modes).map(([id,label])=>
      <button key={id} onClick={()=>setMode(id)} aria-pressed={id===mode}>{label}</button>)}</div>
    {mode==='review' && <section>
      <h3>Decisions to review</h3>
      <p>These suggestions use your dates, income and expenses, along with the forecast you chose and any first-year market change you set. Your actual returns may differ.</p>
      <ol>{notes.map(({title,detail,link,target},i)=><li key={title}>
        <span>{i+1}</span>
        <div><b>{title}</b><p>{detail}</p></div>
        <button className="dc-link" onClick={()=>target.tab||target.page?onGo({...target,tab:target.tab || 'settings'}):setMode(target.mode)}>{link} →</button>
      </li>)}</ol>
    </section>}
    {mode==='optimize' && <Optimizer {...props}/>}
    {mode==='ideas' && <Ideas {...props}/>}
    {!!notices.length && <button className="dc-link dc-notices" onClick={()=>onGo({tab:'history'})}>Review {notices.length} financial {notices.length===1?'note':'notes'} behind these results →</button>}
  </div>;
}

export function DecisionCenter(props) {
  return <Center key={JSON.stringify(props.inputs)} {...props}/>;
}

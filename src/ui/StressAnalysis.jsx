import { ageLabel, yearInText, yearLabel } from './yearLabels.js';
import {useEffect, useRef, useState} from 'react';
import { Fold } from './SectionRow.jsx';
import { OptionChart } from './OptionChart.jsx';
import { homeSaleFor } from './homeSale.js';
import { comparisonInheritances } from './inheritance.js';
import { SaleAmount } from './HomeSale.jsx';
import {computeShortfallInfo} from '../finance/engine.js';
import { hasRetirementSpending } from './planStories.js';
import {rateLabel} from './useSpendingSearch.js';
import {stressFigures, stressNotice, stressTrial} from './stressModel.js';
import {sequenceTrials, sequenceWindow, stressTimeline, sweepOptions} from './stressAnalysis.js';

const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const money=value=>Number.isFinite(value) ? dollars.format(value) : '—';

function useStressWorker() {
  const worker=useRef(null);
  const [state,set]=useState({});
  useEffect(()=>()=>worker.current?.terminate(),[]);
  function cancel() {
    worker.current?.terminate();
    worker.current=null;
    set({});
  }
  function run(request) {
    cancel();
    try {
      const task=new Worker(new URL('./stressAnalysis.worker.js',import.meta.url),{type:'module'});
      worker.current=task;
      set({running:true});
      task.onmessage=({data})=>{
        if (worker.current!==task) return;
        if (data.done) set({running:true,done:data.done});
        else {cancel();set(data);}
      };
      task.onerror=()=>{if (worker.current===task) {cancel();set({error:'We couldn’t finish these tests. Please try again.'});}};
      task.postMessage(request);
    } catch {
      cancel();
      set({error:'This browser couldn’t start the tests. Reload the page and try again after saving your plan.'});
    }
  }
  return {...state,run,cancel};
}

function MatchedMarkets({inputs,trial}) {
  const {running,done,report,error,run,cancel}=useStressWorker();
  return <div className="stress-matched">
    <h4>How often are all bills paid?</h4>
    <p>We test both plans against the same 500 sets of market swings. Each plan keeps its own expected returns and any first-year drop you set. We turn off automatic spending cuts. A longer plan has more years of bills to cover.</p>
    <button className="text-action" type="button" onClick={()=>running ? cancel() : run({inputs,trial:trial.plan})}>
      {running?'Cancel market test':'Run 500 matched markets'}</button>
    <div role="status">
      {running && 'Testing '+(done || 0)+' of 500 markets…'}
      {report && <>
        <div className="stress-numbers">{report.map((score,i)=><div key={i}>
          {i===0?'Current plan':trial.name}<strong>{rateLabel(score)}</strong>
          {score.funded} of 500 funded{score.unresolved>0 && ', '+score.unresolved+' unresolved'}
        </div>)}</div>
        <p>Running the same test again uses the same simulated markets. If you see a range, the high end assumes every unfinished test covered all bills.</p>
      </>}
    </div>
    {error && <p role="alert" className="notice" data-level="problem">{error}</p>}
  </div>;
}

export function Impact({open,trial,real,onYear,matched=true,children}) {
  const [year,pick]=useState(null);
  const rows=stressTimeline(open,trial,real);
  const sale=homeSaleFor(trial.plan,trial.results,real);
  const last=rows.findLast(row=>row.open!=null);
  const worst=rows.reduce((min,row)=>row.difference!=null && row.difference<min.difference?row:min,rows[0]);
  const {shortfallYearCount:unpaid,firstShortfallYear}=computeShortfallInfo(trial.results);
  const gapChange=rows.reduce((sum,row)=>row.openUnpaid==null ? sum : sum+row.unpaid-row.openUnpaid,0);
  return <div className="stress-impact">
    <OptionChart title="Year-end portfolio value" real={real} rows={rows} source={trial.results} onYear={onYear}
      sales={sale?[sale]:[]}
      deposits={comparisonInheritances([{plan:'Current plan',inputs:open.plan,results:open.results},
        {plan:trial.name,inputs:trial.plan,results:trial.results}],real)}
      initialYear={worst.year} selectedYear={year} onSelectYear={pick} series={[['open','Current plan'],['total',trial.name]]}
      road={{missingBudget:!hasRetirementSpending(trial.plan,trial.results),events:[
        {year:firstShortfallYear,type:'shortfall',label:'First shortfall'}]}}
      details={row=><p>{row.open==null?'Beyond your current plan.':'Difference: '+money(row.difference)}
        <br/>Amount still needed in this test: {money(row.unpaid)}</p>}/>
    <div className="stress-numbers">
      <div>Portfolio change in {yearLabel(last.year,trial.results)}<strong>{money(last.difference)}</strong>Last shared year</div>
      <div>Lowest difference<strong>{money(worst.difference)}</strong>At the end of <button className="text-action" type="button" onClick={()=>pick(worst.year)}>{yearLabel(worst.year,trial.results)}</button></div>
      <div>Change in total shortfall<strong>{money(gapChange)}</strong>Through {yearLabel(last.year,trial.results)}</div>
      <div>Years with a shortfall<strong>{unpaid}</strong>Under {trial.name}</div>
    </div>
    <p>Year-end portfolio value in {real?'today’s dollars':'future dollars'}. {last.year!==rows.at(-1).year && 'Your current plan ends earlier. We compare the years both plans cover.'}</p>
    {children}
    <Fold title="Annual balances and shortfalls" value={rows.length+(rows.length===1?' year':' years')}>
      <p>Choose a year to open its details in the original plan. Run the test again after changing your plan.</p>
      <div className="stress-scroll stress-years" tabIndex={0} role="region" aria-label="Yearly stress comparison">
        <table>
          <thead><tr>{['Year','Current portfolio value','Test portfolio value','Change','Current shortfall','Test shortfall'].map(k=><th key={k} scope="col">{k}</th>)}</tr></thead>
          <tbody>{rows.map(row=><tr key={row.year}>
            <th scope="row">{row.open==null ? yearLabel(row.year,trial.results) : <button className="text-action" type="button" onClick={()=>onYear(row.year)}>{yearLabel(row.year,trial.results)}</button>}{sale?.year===row.year && <SaleAmount sale={sale}/>}</th>
            {['open','total','difference','openUnpaid','unpaid'].map(key=><td key={key}>{money(row[key])}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
    </Fold>
    {matched && <MatchedMarkets inputs={open.plan} trial={trial}/>}
  </div>;
}

function focusResult(node) {
  if (node) {
    node.focus({preventScroll:true});
    node.scrollIntoView({block:'center'});
  }
}

function SweepForm({choice,inputs,results,real,onYear,onSave,onIncome,values,change}) {
  const {variable,other,id}=choice;
  const [pick,select]=useState(null);
  const task=useStressWorker();
  const from=values.from ?? choice.low;
  const to=values.to ?? choice.high;
  const caption=value=>variable.percent ? value+'%' : id==='life'?value+' extra years':money(value);
  const label=value=>choice.name+', '+caption(value);
  const price=real?'real':'nominal';
  const funded=task.report?.filter(row=>!row.error && !row[price].firstGap) ?? [];
  const worstFunded=['crash','returns'].includes(id) ? funded[0] : funded.at(-1);
  const firstYear=values.ssReductionYear ?? other.find(field=>field.field==='ssReductionYear')?.value;
  const notice=task.report && stressNotice(id,inputs,firstYear,task.report.map(row=>row.effect));
  const first=task.report?.[0]?.[price];
  const last=task.report?.at(-1)?.[price];
  const basis=real?'today’s dollars':'future dollars';
  function numberField(key,label,rule,value) {
    return <label key={key}>{label}
      <input type="number" step={rule.percent?'any':1} min={rule.min} max={rule.max} required
        value={value} onChange={e=>{task.cancel();select(null);change({...values,[key]:e.target.value});}}/>
      {key.endsWith('Year') && <small>{ageLabel(value,results)}</small>}
    </label>;
  }
  function run(event) {
    event.preventDefault();
    select(null);
    task.run({inputs,range:{id,from,to,values}});
  }
  function inspect(row) {
    const trial=stressTrial(inputs,[id],{...values,[variable.field]:row.value});
    select({...trial,name:label(row.value)});
  }
  return <>
    <form className="stress-extra" onSubmit={run}>
      <h3>{variable.label}</h3>
      <p>{choice.note} For each amount, we start with your current plan and change only the settings in this test.</p>
      <div className="stress-fields">
        {numberField('from','From',variable,from)}
        {numberField('to','To',variable,to)}
        {other.map(rule=>numberField(rule.field,rule.label,rule,values[rule.field] ?? rule.value))}
      </div>
      <div className="stress-actions">
        <button className="primary-action" disabled={task.running}>Test range</button>
        {task.running && <button className="text-action" type="button" onClick={task.cancel}>Cancel</button>}
      </div>
    </form>
    {task.error && <p role="alert" className="notice" data-level="problem">{task.error}</p>}
    {task.report && <section className="stress-results">
      <h3 role="status">{notice?.title ?? (worstFunded ? 'Largest setback your plan covered in this test: '+caption(worstFunded.value) : 'None of these tests showed that you could cover every bill')}</h3>
      {notice ? <p>{notice.detail} {notice.income && <button className="text-action" type="button" onClick={onIncome}>Review income</button>}</p> : <>
        {id==='benefits' && first && last && <p>For cuts starting in {yearInText(firstYear,inputs)}, your projected ending portfolio value is <strong>{money(first.total)}</strong> with a {caption(from)} cut and <strong>{money(last.total)}</strong> with a {caption(to)} cut in {basis}.</p>}
        <p>Your plan covered every bill in {funded.length} of {task.report.length} tests. Amounts between the ones we tried could give different results. Check each row for warnings or incomplete results.</p>
      </>}
      <p>Totals use {basis}.</p>
      <div className="stress-scroll" tabIndex={0} role="region" aria-label="Range results">
        <table><thead><tr>{['Value','First year with a shortfall','Total still needed','End year','Ending portfolio value','Details'].map(s=><th key={s} scope="col">{s}</th>)}</tr></thead>
          <tbody>{task.report.map(row=><tr key={row.value} aria-selected={pick?.name===label(row.value)}>
            <th scope="row">{caption(row.value)}</th>
            {row.error ? <td colSpan={5}>Couldn’t finish: {row.error}</td> : <>
              <td className={row[price].firstGap?'stress-gap':''}>{row[price].firstGap ? yearLabel(row[price].firstGap,inputs) : 'None'}</td>
              <td>{money(row[price].unpaid)}</td><td>{yearLabel(row[price].end,inputs)}</td><td>{money(row[price].total)}</td>
              <td><button className="text-action" type="button" aria-label={'See details for '+caption(row.value)} onClick={()=>inspect(row)}>{pick?.name===label(row.value)?'Selected':'See details'}</button></td>
            </>}
          </tr>)}</tbody>
        </table>
      </div>
      {pick && <div className="stress-inspected" key={pick.name}>
        <h4 role="status" tabIndex={-1} ref={focusResult}>{pick.name}</h4>
        <button className="text-action" type="button" onClick={()=>onSave(pick.plan,pick.name)}>Save selected test as a new plan</button>
        <Impact open={{plan:inputs,results}} trial={pick} real={real} onYear={onYear} matched={!notice}/>
      </div>}
    </section>}
  </>;
}

export function StressRange({inputs,initialStress,...props}) {
  const choices=sweepOptions(inputs);
  const [selected,choose]=useState(initialStress);
  const [values,change]=useState({});
  const choice=choices.find(c=>c.id===selected) ?? choices[0];
  return <>
    <p>How much of a setback could your plan handle? Choose a range and try up to 11 evenly spaced values. Select a completed test to see the details.</p>
    <label className="stress-choice">What should vary?
      <select value={choice.id} onChange={e=>{choose(e.target.value);change({});}}>
        {choices.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>
    {/* Retain the chosen range on Back, but discard results from earlier plan inputs. */}
    <SweepForm key={JSON.stringify([choice.id,inputs])} choice={choice} values={values} change={change} inputs={inputs} {...props}/>
  </>;
}

export function ReturnOrder({inputs,results,real,onYear}) {
  const {first,max,ordinaryReturn}=sequenceWindow(inputs);
  const [values,change]=useState(()=>[-30,-5,12,18,24].slice(0,max));
  const [trials,show]=useState(null);
  const [pick,select]=useState(0);
  const [error,warn]=useState('');
  if (max<2) return <p role="status">This test needs at least two retirement years. Extend your planning age to compare sequences.</p>;
  function edit(next) {change(next);show(null);warn('');}
  function run(event) {
    event.preventDefault();
    try {show(sequenceTrials(inputs,values));select(0);}
    catch (err) {warn(err.message);}
  }
  return <>
    <p>What if your worst years come first? We try the same returns in reverse order. The investments have the same compounded return either way, but withdrawing money along the way can change how much you have left.</p>
    <form className="stress-extra" onSubmit={run}>
      <h3>First retirement years</h3>
      <p>Enter annual returns before fees, starting in {yearLabel(first,results)}. Both tests replace any return you set for the first year. After these years, they use your plan’s {(ordinaryReturn*100).toLocaleString('en-US')}% annual return for remaining years. Cash follows your cash rate.</p>
      <div className="stress-fields">
        {values.map((v,i)=><label key={i}>{yearLabel(first+i,results)}, return (%)
          <input type="number" step="any" min={-100} max={100} required value={v} onChange={e=>edit(values.map((n,j)=>i===j?e.target.value:n))}/>
        </label>)}
      </div>
      <div className="stress-actions">
        <button className="text-action" type="button" disabled={values.length>=max} onClick={()=>edit([...values,0])}>+ Add year</button>
        <button className="text-action" type="button" disabled={values.length<=2} onClick={()=>edit(values.slice(0,-1))}>Remove last year</button>
        <button className="primary-action">Compare return order</button>
      </div>
    </form>
    {error && <p role="alert" className="notice" data-level="problem">{error}</p>}
    {trials && <section className="stress-results">
      <h3 role="status">How did timing affect your plan?</h3>
      <p>Preview only. Your saved plan uses a single long-term return. Automatic spending cuts are off for both sequences.</p>
      <div className="stress-scroll" role="region" aria-label="Return order comparison" tabIndex={0}>
        <table><thead><tr>{['Sequence','Early annual returns','First year with a shortfall','Total still needed','Ending portfolio value'].map(t=><th key={t} scope="col">{t}</th>)}</tr></thead>
          <tbody>{trials.map((trial,i)=>{
            const figures=stressFigures(trial.results,trial.plan,real);
            return <tr key={trial.name} aria-selected={pick===i}>
              <th scope="row"><button className="text-action" type="button" aria-pressed={pick===i} onClick={()=>select(i)}>{trial.name}</button></th>
              <td>{trial.returns.map(rate=>(rate*100).toLocaleString('en-US')+'%').join(' → ')}</td>
              <td>{figures.firstGap ? yearLabel(figures.firstGap,trial.results) : 'None'}</td><td>{money(figures.unpaid)}</td><td>{money(figures.total)}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      <p>Choose either order above to compare it with your current plan.</p>
      <Impact open={{plan:inputs,results}} trial={trials[pick]} real={real} onYear={onYear} matched={false}/>
    </section>}
  </>;
}

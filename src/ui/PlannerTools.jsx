import { yearLabel, ageLabel } from './yearLabels.js';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { fmtMoneyFull } from '../finance/engine.js';
import { PAGE_TITLES } from './navigation.js';
import { nextSteps, questionList, questionTrial, trialOutcome } from './retirementQuestions.js';
import { stressFigures } from './stressModel.js';
import { words } from './plannerSearch.js';
import { ProjectionBlocker } from './ProjectionNotices.jsx';
import './PlannerTools.css';

export function ToolDialog({title,onClose,children}) {
  const ref=useRef(null);
  const id=useId();
  // Close before React detaches the dialog so the browser can restore focus
  // to the help or search control that opened it.
  useLayoutEffect(()=>{
    const dialog=ref.current;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={ref} className="planner-tool" aria-labelledby={id}
    onCancel={event=>{event.preventDefault();onClose();}}>
    <div className="tool-heading"><h2 id={id}>{title}</h2><button className="inverse-action" onClick={onClose}>Close</button></div>
    <div className="tool-content">{children}</div>
  </dialog>;
}

function QuickTest({id,inputs,results,real,blocked,onGo,onSetting}) {
  const [amount,setAmount]=useState('');
  const [trial,setTrial]=useState(null);
  const [error,setError]=useState('');
  const gift=id==='gift';
  const first=results.yearlyData[0]?.year;
  const now=new Date();
  const year=Math.max(first,now.getFullYear());
  const month=year===now.getFullYear()?now.getMonth()+1:1;
  const date=new Date(year,month-1).toLocaleDateString('en-US',{month:'long',year:'numeric'});
  const couple=inputs.mode==='couple';
  const people=couple?[inputs.couple.primary,inputs.couple.spouse]:[inputs];
  const stop=people.some(person=>person.deathYear);
  const shared=couple?inputs.couple.shared:inputs;
  if (blocked || !results.summary.calculationValid || !first) return <ProjectionBlocker {...{inputs,results,onGo,onSetting}}>We need a projection before we can run this comparison.</ProjectionBlocker>;
  if (gift && shared.expenseAmount>0) return <p>Your plan already includes a one-time expense. A second test here would replace it.{' '}
    <button className="metric-jump" onClick={()=>onSetting({owner:couple?'shared':'individual',fields:['expenseAmount']})}>Review the one-time expense</button></p>;
  if (gift && year>results.yearlyData.at(-1).year) return <p>This plan ends before the current year.{' '}
    <button className="metric-jump" onClick={()=>onGo({tab:'settings',page:'basics'})}>Review ages and dates in Basics</button></p>;
  function run(event) {
    event.preventDefault();
    try {
      const next=questionTrial(id,inputs,amount,year,month);
      setTrial({original:stressFigures(results,inputs,real),alternative:stressFigures(next.results,next.plan,real),results:next.results});
      setError('');
    } catch(err) { setTrial(null);setError(err.message); }
  }
  return <form onSubmit={run} className="question-test">
    {gift ? <>
      <label>Cash gift in whole dollars
        <input required type="number" min="1" step="1" value={amount} onChange={e=>{setAmount(e.target.value);setTrial(null);setError('');}}/>
      </label>
      <p>We’ll count this as a one-time expense in {date} ({ageLabel(year,results)}), in that year’s dollars. This tests cash flow only. It doesn’t calculate gift taxes.</p>
    </> : <p>We’ll extend {couple?'each person’s plan':'your plan'} to at least age 100. {stop && 'Any year of death you entered still applies, so check those dates first.'}</p>}
    <button className="primary-action">{gift?'Try this gift':'Compare through age 100'}</button>
    {error && <p role="alert">{error}</p>}
    {trial && <div role="status">
      <p><strong>Current plan</strong> · {trialOutcome(results)} The projected portfolio value at the end of {yearLabel(trial.original.end,results)} is {fmtMoneyFull(trial.original.total)}.</p>
      <p><strong>{gift?'With this gift':'With a longer retirement'}</strong> · {trialOutcome(trial.results)} The projected portfolio value at the end of {yearLabel(trial.alternative.end,trial.results)} is {fmtMoneyFull(trial.alternative.total)}.</p>
      {(trial.original.unpaid>0 || trial.alternative.unpaid>0) && <p>To cover all expenses over the years shown, you’d need an extra {fmtMoneyFull(trial.original.unpaid)} in your current plan and {fmtMoneyFull(trial.alternative.unpaid)} {gift?'with the gift.':'with the longer retirement.'}</p>}
      <small>Amounts use {real?'today’s':'future'} dollars. {trial.alternative.end!==trial.original.end && 'The balances are for different years. '}Your plan hasn’t changed.</small>
    </div>}
  </form>;
}

export function RetirementQuestions({initial,inputs,results,real,blocked,spendingHelp,onGo,onClose,onSetting}) {
  const [filter,search]=useState('');
  const [picked,pick]=useState(initial);
  const list=questionList(inputs.mode==='couple');
  const selected=list.find(item=>item.id===picked);
  const quickTest = picked==='gift' || picked==='life';
  const matches=list.filter(item=>{
    const terms=words([item.title,item.description,item.keywords].join(' '));
    return words(filter).every(word=>terms.some(term=>term.startsWith(word)));
  });
  const searchRef=useRef(null);
  const heading=useRef(null);
  const showingQuestion=Boolean(selected);
  useEffect(()=>{(showingQuestion?heading:searchRef).current?.focus();},[showingQuestion]);
  return <ToolDialog title="Retirement questions" onClose={onClose}>
    {selected?<article className="question-answer">
      <button onClick={()=>pick(null)}>← All questions</button>
      <h3 tabIndex={-1} ref={heading}>{selected.title}</h3>
      <p>{selected.description}</p>
      {quickTest && spendingHelp ? <div className="question-test">
        <strong>Everyday retirement costs are missing.</strong>
        <p>{spendingHelp}</p>
        <button className="primary-action" onClick={()=>onGo({tab:'lifestyle'})}>Review everyday costs →</button>
      </div> : <>
        {quickTest && <QuickTest id={picked} {...{inputs,results,real,blocked,onGo,onSetting}}/>}
        <button className="question-open" onClick={()=>onGo(selected.route)}>Open {selected.route.section || (selected.route.page==='basics'?'Basics':PAGE_TITLES[selected.route.tab])} →</button>
      </>}
    </article>:<>
      <label>What would you like to explore?
        <input type="search" ref={searchRef} placeholder="Try retirement age, Social Security or a gift" value={filter} onChange={e=>search(e.target.value)}/>
      </label>
      <div className="question-links">{matches.map(q=>
        <button key={q.id} onClick={()=>pick(q.id)}>{q.title}</button>)}</div>
      {!matches.length && <p>Try a shorter phrase, or <button onClick={()=>search('')}>see all questions</button>.</p>}
    </>}
  </ToolDialog>;
}

export function NextSteps({tab,onGo,simple}) {
  const actions=<div className="next-actions">{nextSteps(tab).map(({label,route})=><button key={label} onClick={()=>onGo(route)}>{label}</button>)}
      <button onClick={()=>onGo({tool:'questions'})}>Explore another question</button>
    </div>;
  return <nav className="next-steps print:hidden" aria-label="Next steps">
    {simple?<details><summary>Explore next steps</summary>{actions}</details>:<><h3>What would you like to do next?</h3>{actions}</>}
  </nav>;
}

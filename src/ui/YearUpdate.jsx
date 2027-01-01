import {useDeferredValue,useId,useMemo,useRef,useState} from 'react';
import {propertyHousehold} from '../finance/propertyDebt.js';
import {balanceRows,reviewBalances} from './balanceReview.js';
import {ToolDialog} from './PlannerTools.jsx';
import {hasRetirementSpending} from './planStories.js';
import {money,projectionFigures} from './trackingModel.js';
import {afterUpdate,expectedBalance,moveToYear,planPeople,previewUpdate} from './yearUpdate.js';
import './YearUpdate.css';

const list=items=>items.length<3 ? items.join(' and ') : items.slice(0,-1).join(', ')+' and '+items.at(-1);
const ageError='Enter a whole age from 1 to 125.';
const readAge=text=>/^\d{1,3}$/.test(text.trim()) && Number(text)>=1 && Number(text)<=125 ? Number(text) : null;

// Before and after use the same last year, so the two amounts compare directly.
function Result({before,after,expected,entered,year}) {
  const last=after.years.at(-1).year;
  const lasts=figures=>figures.gap==null ? 'Through '+figures.years.at(-1).year : 'Short in '+figures.gap;
  const left=figures=>money(figures.years.find(row=>row.year===last)?.total);
  const gap=entered==null || expected==null ? null : entered-expected;
  return <>
    <strong className="yu-answer">{after.gap==null ? 'Your money lasts through '+last+'.' : 'Your money could fall short in '+after.gap+'.'}</strong>
    {gap!=null && <p>Your plan expected {money(expected)} by January {year}. You have {Math.abs(gap)<1 ? 'the same' :
      money(Math.abs(gap))+(gap>0 ? ' more' : ' less')}.</p>}
    <table className="yu-compare">
      <thead><tr><th scope="col">Future dollars</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
      <tbody>
        <tr><th scope="row">Money lasts</th><td>{before ? lasts(before) : 'Not available'}</td><td>{lasts(after)}</td></tr>
        <tr><th scope="row">Left in {last}</th><td>{before ? left(before) : 'Not available'}</td><td>{left(after)}</td></tr>
      </tbody>
    </table>
  </>;
}

function UpdateForm({inputs,results,year,onApply,onSave,onClose}) {
  const uid=useId();
  const form=useRef(null);
  const couple=inputs.mode==='couple';
  const start=propertyHousehold(inputs).projectionStartYear;
  const people=planPeople(inputs).map(owner=>({owner,person:couple ? inputs.couple[owner] : inputs}));
  const [ages,setAges]=useState(()=>Object.fromEntries(people.map(({owner,person})=>[owner,String(person.currentAge+year-start)])));
  const [values,setValues]=useState([]);
  const [attempted,setAttempted]=useState(false);
  const wrongAge=people.some(({owner})=>readAge(ages[owner])==null);
  // Balances belong to the moved plan, where money inherited last year is a holding.
  const rows=useMemo(()=>{
    try { return {inventory:balanceRows(moveToYear(inputs,year).inputs)}; }
    catch (err) { return {problem:err.message}; }
  },[inputs,year]);
  const review=reviewBalances(rows.inventory ?? [],values);
  const missing=review.rows.filter(row=>row.error).length;
  const entry=useDeferredValue(useMemo(()=>({ages,values}),[ages,values]));
  const update=useMemo(()=>{
    if (!rows.inventory) return null;
    const chosen=Object.fromEntries(Object.entries(entry.ages).map(([owner,text])=>[owner,readAge(text)]));
    const entered=reviewBalances(rows.inventory,entry.values);
    if (Object.values(chosen).includes(null) || entered.rows.some(row=>row.error)) return null;
    try {
      const moved=moveToYear(inputs,year,chosen);
      return {...moved,...previewUpdate(moved.inputs,entered),amount:entered.rows.length ? entered.amount : null};
    } catch (err) { return {problem:err.message}; }
  },[inputs,year,rows,entry]);
  const ready=update?.results && !wrongAge && !missing;
  const showResult=ready && hasRetirementSpending(update.inputs,update.results);
  const check=afterUpdate(inputs,results,year);
  if (rows.problem) return <><p className="notice" data-level="problem" role="alert">{rows.problem} Then update your plan for {year}.</p>
    <div className="dialog-actions"><button type="button" className="secondary-action" onClick={onClose}>Close</button></div></>;
  function finish(action) {
    setAttempted(true);
    if (ready) return action(update.inputs);
    requestAnimationFrame(()=>{
      const wrong=form.current?.querySelector('[aria-invalid=true]');
      wrong?.focus();
      wrong?.scrollIntoView({block:'center'});
    });
  }
  return <form ref={form} noValidate className="year-update" onSubmit={event=>{event.preventDefault();finish(onApply);}}>
    <p>Enter your balances from January 1, {year}. Your plan moves from {start} to {year}, and your retirement {couple ? 'ages stay' : 'age stays'} the same.</p>
    <div className="yu-ages">
      {people.map(({owner,person})=>{
        const wrong=readAge(ages[owner])==null;
        return <label key={owner} htmlFor={uid+owner}>{couple ? 'Age '+(person.name || (owner==='primary' ? 'the first person' : 'the second person'))+' turns in '+year : 'Age you turn in '+year}
          <input id={uid+owner} inputMode="numeric" maxLength={3} value={ages[owner]} aria-invalid={wrong} aria-describedby={wrong ? uid+owner+'-error' : undefined}
            onChange={event=>setAges({...ages,[owner]:event.target.value})}/>
          {wrong && <span className="yu-error" id={uid+owner+'-error'}>{ageError}</span>}
        </label>;
      })}
    </div>
    {review.rows.length>0 ? <div className="yu-balances">
      <div className="yu-row yu-heading" aria-hidden="true"><span>Account</span><span>In your plan</span><span>January 1, {year}</span></div>
      {review.rows.map((row,i)=>{
        const issue=row.error && (attempted || values[i]?.trim());
        return <div className="yu-row" key={row.id}>
          <label htmlFor={uid+i}>{row.label}{row.debt && <small>Enter what you owe</small>}</label>
          <span id={uid+i+'-was'}><span className="sr-only">In your plan: </span>{money(row.opening)}</span>
          <span className="yu-money"><span aria-hidden="true">$</span><input id={uid+i} inputMode="decimal" maxLength={28} value={values[i] ?? ''}
            aria-invalid={!!issue} aria-describedby={uid+i+'-was'+(issue ? ' '+uid+i+'-error' : '')}
            onChange={event=>{const next=values.slice();next[i]=event.target.value;setValues(next);}}/></span>
          {issue && <span className="yu-error" id={uid+i+'-error'}>{row.error}</span>}
        </div>;
      })}
      <div className="yu-row yu-total"><strong>Total</strong><span>{money(review.previous)}</span><strong>{review.amount==null ? '' : money(review.amount)}</strong></div>
    </div> : <p className="notice">Your plan has no balances yet. Add them in Accounts &amp; contributions after you update.</p>}
    <section className="yu-result" aria-label="Your plan after the update" aria-live="polite">
      {update?.problem ? <p className="yu-error">{update.problem}</p>
        : showResult ? <Result before={projectionFigures(results,inputs)} after={projectionFigures(update.results,update.inputs)}
          expected={expectedBalance(results,year)} entered={update.amount} year={year}/>
        : ready ? <p>Add your retirement spending to see how long your money could last.</p>
        : <p>{missing>0 ? 'Enter '+(missing===1 ? 'the last balance' : 'all '+review.rows.length+' balances')+' to see your result.' : ageError}</p>}
      {update?.basisWarning && <p className="notice" data-level="warning">{update.basisWarning}</p>}
    </section>
    {ready && update.moved.length>0 && <div className="yu-moved">
      <h3>Also moved to {year}</h3>
      <dl>{update.moved.map(({name,value},i)=><div key={i}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    </div>}
    {ready && update.check.length>0 && <p className="notice" data-level="warning">Check the balance and payments for {list(update.check)} after you update.</p>}
    <p className="yu-note">Spending, pay and benefits stay as you entered them and now count as {year} dollars. Raise any that went up.
      {check.length>0 && <> Also update {list(check)} if {check.length===1 ? 'that' : 'any of those'} changed in {year-1}.</>}</p>
    <div className="dialog-actions">
      <button type="button" className="secondary-action" onClick={onClose}>Cancel</button>
      <button type="button" className="secondary-action" onClick={()=>finish(next=>onSave(next,'Plan for '+year))}>Save a copy</button>
      <button className="primary-action">Update my plan</button>
    </div>
  </form>;
}

// One window for the yearly update. Nothing changes until the person chooses
// Update my plan, and Save a copy leaves the open plan alone.
export function YearUpdate({inputs,year,issue,onClose,...props}) {
  const start=propertyHousehold(inputs).projectionStartYear;
  const waiting=issue ? issue+' Then update your plan for '+year+'.' : start>=year
    ? 'Your plan already starts in '+start+'. Come back each January to move it forward a year and enter your new balances.' : '';
  return <ToolDialog title={waiting && !issue ? 'Yearly update' : 'Update your plan for '+year} form={!waiting} onClose={onClose}>
    {waiting ? <p>{waiting}</p> : <UpdateForm {...{inputs,year,onClose,...props}}/>}
  </ToolDialog>;
}

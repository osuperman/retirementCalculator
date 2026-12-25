import {useEffect, useRef, useState} from 'react';
import {accountGroups, accountListError, accountSum, applyAccountList} from '../finance/accountList.js';
import {accountColor} from './accountPalette.js';
import {yearLabel} from './yearLabels.js';
import './AccountManager.css';

const dollars = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2});
const money = n => dollars.format(n);
const blank = () => ({name:'',institution:'',amount:''});
const number = amount => amount === '' ? NaN : Number(amount);

function AccountEditor({group,onApply,onClose}) {
  const {field,label,title,amount,rows,stale,hint,singleOnly} = group;
  const modal = useRef(null);
  const [items,setItems] = useState(()=>rows.length ? rows : [{...blank(),amount:amount || ''}]);
  const [review,setReview] = useState(false);
  const [clear,setClear] = useState(false);
  const chosen = clear ? null : items.map(row=>({...row,amount:number(row.amount)}));
  const error = chosen?.length && accountListError({accountList:{[field]:chosen}},group.owner);
  const total = clear ? amount : accountSum(chosen);
  useEffect(()=>{
    const dialog = modal.current;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  useEffect(()=>{modal.current.querySelector('h3').focus();},[review]);
  function edit(index,key,value) {
    setItems(items.map((row,i)=> i===index ? {...row,[key]:value} : row));
  }
  const removeNames = () => {setClear(true); setReview(true);};
  return <dialog className="accounts-modal" ref={modal} aria-labelledby="accounts-title" onCancel={onClose}>
    <form onSubmit={event=>{
      event.preventDefault();
      if (review) onApply(chosen);
      else if (!error) setReview(true);
    }}>
      <p>{title}</p>
      <h3 id="accounts-title" tabIndex={-1}>{review ? 'Review changes · ' : ''}{label}</h3>
      {stale && !review && <p className="accounts-alert">Your plan uses {money(amount)}. The older breakdown adds up to {money(accountSum(rows))}. Edit the list or keep your plan total and remove the old names.</p>}
      {!review && <>
        <p>List all the accounts in this group. Their balances will replace the total in your plan. When you split one balance into two, remember to reduce the original amount.</p>
        <p>Use a nickname like “Work 401(k)”. Anything you type here appears in saved plans and exports.</p>
        {items.map((item,i)=><fieldset key={i}>
          <legend>Account {i+1}</legend>
          <label>Name<input maxLength={80} required value={item.name} onChange={e=>edit(i,'name',e.target.value)} /></label>
          <label>Institution (optional)<input maxLength={80} value={item.institution} onChange={e=>edit(i,'institution',e.target.value)} /></label>
          <label>Balance ($)<input type="number" step=".01" min="0" required value={item.amount} onChange={e=>edit(i,'amount',e.target.value)} /></label>
          <button type="button" aria-label={'Remove account '+(i+1)} onClick={()=>setItems(items.filter((_,index)=>i!==index))}>Remove</button>
        </fieldset>)}
        <div className="accounts-actions">
          {(!singleOnly || !items.length) && <button type="button" onClick={()=>setItems([...items,blank()])}>+ Add account</button>}
          {rows.length>0 && <button type="button" onClick={removeNames}>Keep plan total and clear names</button>}
        </div>
        {!!error && <p className="accounts-alert">{error}</p>}
      </>}
      {review && chosen?.map((item,index)=><div className="accounts-line" key={index}>
        <span>{item.name}{item.institution && ' · '+item.institution}</span><b>{money(item.amount)}</b>
      </div>)}
      {clear ? <p className="accounts-alert">The account list will be removed. Your plan will still use {money(amount)}.</p> :
        !items.length && <p className="accounts-alert">Removing all accounts changes this balance to $0.</p>}
      <div className="accounts-change" aria-live="polite">
        <div>Current plan<strong>{money(amount)}</strong></div>
        <div>Proposed total<strong>{Number.isFinite(total) ? money(total) : '—'}</strong></div>
        <div>Change<strong>{Number.isFinite(total) ? money(total-amount) : '—'}</strong></div>
      </div>
      {hint && <p>{hint}</p>}
      {review && <p>Only this group changes. We’ll keep your contributions, tax basis and account rules as you entered them. Save your plan to keep the new balances.</p>}
      <div className="accounts-actions">
        <button type="submit" className="primary-action" disabled={!review && !!error}>{review ? 'Apply to plan' : 'Review changes'}</button>
        {review && <button type="button" onClick={()=>{setClear(false);setReview(false);}}>Back to editing</button>}
        <button type="button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  </dialog>;
}

export function AccountManager({inputs,results,onApply,onYear,onPage,onGo}) {
  const [editing,setEditing] = useState(null);
  const [expanded,setExpanded] = useState([]);
  const [notice,notify] = useState('');
  const sections = accountGroups(inputs);
  const total = sections.reduce((value,s)=>value+s.total,0);
  const groups = sections.flatMap(section=>section.groups);
  const conflicts = groups.filter(g=>g.stale);
  const id = g=>g.owner+'-'+g.field;
  const allOpen=groups.every(g=>expanded.includes(id(g)));
  const debt = (inputs.mode==='couple' ? inputs.couple.shared : inputs).creditCardDebt || 0;
  const first = results.yearlyData.find(row=>row.phase!=='accumulation');
  const close = ()=>setEditing(null);
  return <section className="accounts-view print:hidden" aria-label="Account balances">
    <div className="accounts-line">
      <h3>What am I starting with?</h3>
      <button type="button" onClick={()=>onPage('savings')}>Balances and contributions →</button>
    </div>
    <p>Opening balances · {results.yearlyData.length ? yearLabel(results.yearlyData[0].year,results) : 'Start of the plan'}</p>
    <div className="accounts-change">
      <div>Account balances<strong>{money(total)}</strong></div>
      <div>Less credit card debt<strong>{money(debt)}</strong></div>
      <div>Starting portfolio value<strong>{money(total-debt)}</strong></div>
    </div>
    {total>0 && <div className="accounts-bar" aria-hidden="true">{groups.filter(g=>g.amount>0).map(g=>
      <span key={g.owner+g.field} style={{width:g.amount/total*100+'%',background:accountColor(g.series)}} />)}</div>}
    <p>Home equity, mortgages and other loans are separate. <button type="button" onClick={()=>onGo({tab:'property'})}>Review property and debt →</button></p>
    <div className="accounts-line">
      <p>Open a group to see the accounts you’ve listed and their share of your total account balances.</p>
      <button type="button" onClick={()=>setExpanded(allOpen?[]:groups.map(id))}>{allOpen?'Collapse all':'Expand all'}</button>
    </div>
    {notice && <p role="status" className="accounts-saved">{notice}</p>}
    {inputs.mode==='couple' && <p>Cash and brokerage balances are shared. Each person has separate retirement accounts and HSAs. Inherited balances are available in the individual plan only.</p>}
    {conflicts.map(g=>{
      const listed=accountSum(g.rows);
      const difference=listed-g.amount;
      return <div className="accounts-alert" key={id(g)} role="status">
        <div className="accounts-line">
          <b>Check {g.title} · {g.label}</b>
          <button type="button" aria-haspopup="dialog" onClick={()=>setEditing(g)}>Review difference →</button>
        </div>
        The accounts you listed total {money(listed)}. That’s {money(Math.abs(difference))} {difference>0?'more':'less'} than the {money(g.amount)} used in your plan.
      </div>;
    })}
    {sections.map(({title,owner,groups,total})=><section className="accounts-owner" key={owner}>
      <div className="accounts-line"><h4>{title}</h4><strong>{money(total)}</strong></div>
      {groups.map(g=>{
        const open=expanded.includes(id(g));
        return <div className={'accounts-group'+(g.stale?' accounts-alert':'')} key={g.field} data-account-group={id(g)}>
        <button type="button" className="accounts-toggle" aria-expanded={open} aria-controls={id(g)}
          onClick={()=>setExpanded(open?expanded.filter(key=>key!==id(g)):[...expanded,id(g)])}>
          <span aria-hidden="true">{open?'⌄':'›'}</span><i aria-hidden="true" style={{background:accountColor(g.series)}}/>
          {g.label}{g.stale && ' · Check total'}
        </button>
        <strong>{money(g.amount)}</strong>
        <button type="button" aria-haspopup="dialog" onClick={()=>setEditing(g)}>
          {g.stale ? 'Reconcile' : g.rows.length ? 'Edit accounts' : g.amount ? 'Organize' : 'Add account'}
          <span className="sr-only"> · {title} · {g.label}</span>
        </button>
        <div id={id(g)} hidden={!open} className="accounts-listed">
          {total>0 && <p>{(g.amount/total*100).toLocaleString('en-US',{maximumFractionDigits:1})}% of {title.toLowerCase()} before debt</p>}
          {g.rows.length>0 ? <ul>{g.rows.map((row,i)=><li key={i}><span>{row.name}{row.institution && ' · '+row.institution}</span><b>{money(row.amount)}</b></li>)}</ul> :
            <p>{g.amount?'Choose Organize to list the accounts that make up this total.':'There are no accounts in this group yet.'}</p>}
          {g.stale && <p><b>Listed total {money(accountSum(g.rows))}</b> · Choose Reconcile to review both amounts.</p>}
          {g.hint && <p>{g.hint}</p>}
        </div>
      </div>;})}
    </section>)}
    <div className="accounts-actions">
      <button type="button" onClick={()=>onPage('taxes')}>Tax and account details →</button>
      {first && <button type="button" onClick={()=>onYear(first.year,'accounts')}>See projected accounts in {yearLabel(first.year,results)} →</button>}
    </div>
    <p>We use the same growth, withdrawal and tax assumptions for all accounts in each group.</p>
    {editing && <AccountEditor group={editing} onClose={close} onApply={rows=>{
      onApply(applyAccountList(inputs,editing.owner,editing.field,rows));
      notify(editing.label+' updated in your current plan. Save the plan to keep your changes.');
      setExpanded([...new Set([...expanded,id(editing)])]);
      close();
    }}/>}
  </section>;
}

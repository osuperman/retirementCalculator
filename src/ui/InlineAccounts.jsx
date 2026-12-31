import {useId,useState} from 'react';
import {accountListError,accountSum,accountTypes,applyAccountList} from '../finance/accountList.js';
import {confirmAction} from './confirmAction.js';
import {finishFieldEdit} from './finishFieldEdit.js';
import {revealSection} from './revealSection.js';
import './AccountManager.css';

const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});

function accountLink(index,balance=false) {
  return <button className="text-action" type="button" onClick={event=>{
    const group=event.currentTarget.closest('[data-balance]').querySelectorAll('fieldset')[index];
    revealSection(group?.querySelector(balance?'input[type=number]':'input')?.closest('label'),true);
  }}>{balance?'Edit balance ':'Edit account '}{index+1}</button>;
}

// Use the same validation as the list itself so a duplicate links to the
// repeated name and an invalid amount links to the correct account.
function accountProblem(rows,field,owner) {
  const validate=list=>accountListError({accountList:{[field]:list}},owner);
  // Once a prefix contains a duplicate or an invalid amount, every longer
  // prefix fails too. Avoid validating the entire list for each account.
  let index=0, last=rows.length-1;
  while (index<last) {
    const mid=Math.floor((index+last)/2);
    if (validate(rows.slice(0,mid+1))) last=mid;
    else index=mid+1;
  }
  const balance=!validate(rows.slice(0,index+1).map(row=>({...row,amount:0})));
  return {index,balance};
}

// Keep an existing combined balance in the plan until its whole breakdown
// is ready. There is never a row prefilled with the combined amount.
function SplitBalance({amount,owner,field,apply,cancel}) {
  const blank=()=>({name:'',institution:'',amount:''});
  const [draft,setDraft]=useState(()=>[blank(),blank()]);
  const update=(index,patch)=>setDraft(draft.map((row,i)=>i===index?{...row,...patch}:row));
  const rows=draft.map(row=>({...row,amount:Number(row.amount)}));
  const remaining=(Math.round(amount*100)-Math.round(accountSum(rows)*100))/100;
  const complete=draft.every(row=>row.name.trim() && row.amount!=='');
  const issue=complete && accountListError({accountList:{[field]:rows}},owner);
  const errorId=useId();
  const problem=issue && accountProblem(rows,field,owner);
  const missing=draft.findIndex(row=>!row.name.trim() || row.amount==='');
  const correction=(i,balance)=>problem && problem.index===i && problem.balance===balance
    ? {'aria-invalid':true,'aria-describedby':errorId} : {};
  return <>
    <p>Divide {money.format(amount)} among these accounts. Your plan keeps the same total.</p>
    {draft.map((row,i)=><fieldset key={i}>
      <legend>Account {i+1}</legend>
      <label>Account name<input {...correction(i,false)} autoFocus={i===0} maxLength={80} value={row.name} onChange={event=>update(i,{name:event.target.value})}/></label>
      <label>Balance ($)<input {...correction(i,true)} type="number" min={0} step="0.01" value={row.amount} onChange={event=>update(i,{amount:event.target.value})}/></label>
      {draft.length>2 && <button className="text-action" type="button" onClick={()=>setDraft(draft.filter((_,index)=>index!==i))}>Remove</button>}
    </fieldset>)}
    <p role="status">{remaining<0?'Reduce the balances by '+money.format(-remaining)+' to match the total.':remaining?'Assign the remaining '+money.format(remaining)+'.':'The balances match the total.'}{' '}
      {missing>=0 ? <>Enter {draft[missing].name.trim()?'a balance':'a name'} for account {missing+1}. {accountLink(missing,!!draft[missing].name.trim())}</>
        : !issue && remaining!==0 && accountLink(rows.length-1,true)}
    </p>
    {issue && <p id={errorId} role="alert" className="notice" data-level="problem">{issue} {accountLink(problem.index,problem.balance)}</p>}
    <div className="flex flex-wrap gap-4">
      <button className="text-action" type="button" onClick={()=>setDraft([...draft,blank()])}>+ Add account</button>
      <button className="text-action" type="button" disabled={!complete || !!issue || remaining!==0} onClick={()=>{apply(rows);cancel();}}>Use this list</button>
      <button className="text-action" type="button" onClick={cancel}>Cancel</button>
    </div>
  </>;
}

function AccountName({row,rows,index,field,owner,apply}) {
  const [draft,setDraft]=useState(null);
  const [error,warn]=useState('');
  function commit() {
    if (draft===null) return;
    const next=rows.map((item,i)=>i===index?{...item,...draft}:item);
    const issue=accountListError({accountList:{[field]:next}},owner);
    if (issue) warn('Enter a distinct name for this institution. We kept the previous name.');
    else { apply(next); warn(''); }
    setDraft(null);
  }
  const input=(key,label)=><label>{label}<input maxLength={80} value={draft?.[key]??row[key]}
    onChange={event=>setDraft({[key]:event.target.value})} onBlur={()=>finishFieldEdit(commit)}
    onKeyDown={event=>{if(event.key==='Enter') event.currentTarget.blur();}}/></label>;
  return <>
    {input('name','Account name')}
    {input('institution','Institution (optional)')}
    {error && <p role="alert" className="notice" data-level="problem">{error} {accountLink(index)}</p>}
  </>;
}

export function InlineAccounts({inputs,owner,field,onApply,children,number:_MoneyInput}) {
  const [mode,setMode]=useState(null);
  const [pending,setPending]=useState(null);
  const [issue,setIssue]=useState('');
  const plan=owner==='individual'?inputs:inputs.couple[owner];
  const type=accountTypes.find(t=>t.field===field);
  const rows=plan.accountList?.[field]??[];
  const amount=plan[field]??0;
  const listed=accountSum(rows);
  const duplicate=rows.length>0 && accountListError({accountList:{[field]:rows}},owner);
  const stale=!duplicate && rows.length>0 && Math.round(amount*100)!==Math.round(listed*100);
  const unnamedIndex=rows.findIndex(row=>/^account \d+$/i.test(row.name) && !row.institution);
  const unnamed=unnamedIndex!==-1;
  const apply=next=>onApply(applyAccountList(inputs,owner,field,next));
  const adding=pending!==null;
  const add=()=>{
    setIssue('');
    setPending('');
    requestAnimationFrame(()=>document.querySelector('[data-balance="'+owner+'-'+field+'"] [data-new-name]')?.focus());
  };
  const cancel=()=>{setPending(null);setIssue('');setMode(null);};
  function nameAccount(moveToBalance) {
    if (!pending?.trim()) return;
    const name=pending.trim();
    if (/^account \d+$/i.test(name)) {
      setIssue('Use a nickname that identifies the account.');
      return;
    }
    // Naming a combined balance transfers it into the first row exactly once.
    const next=[...rows,{name,institution:'',amount:rows.length?0:Math.round(amount*100)/100}];
    const error=accountListError({accountList:{[field]:next}},owner);
    if (error) {setIssue(error);return;}
    apply(next);
    cancel();
    if (moveToBalance) requestAnimationFrame(()=>{
      const fields=document.querySelectorAll('[data-balance="'+owner+'-'+field+'"] fieldset input[type="number"]');
      fields[rows.length]?.focus();
    });
  }
  const clear=async()=>{
    if (await confirmAction('Keep '+money.format(amount)+' as the total and remove the names and individual balances for '+type.label+'?', 'Keep total only')) apply(null);
  };
  const choose=!rows.length && amount>0 && mode;
  return <div data-review-owner={owner} className={'inline-accounts'+(rows.length || adding || choose?' has-accounts':'')}>
    <div data-review-field={field} data-balance={owner+'-'+field}>
      {choose ? <>
        <strong>{type.label}</strong>
        {mode==='split' ? <SplitBalance {...{amount,owner,field,apply,cancel}}/> : <>
          <p>Does {money.format(amount)} cover one account or several?</p>
          <div className="flex flex-wrap gap-4">
            <button className="text-action" autoFocus type="button" onClick={()=>{setMode(null);add();}}>Name one account</button>
            <button className="text-action" type="button" onClick={()=>setMode('split')}>Split this total</button>
            <button className="text-action" type="button" onClick={cancel}>Cancel</button>
          </div>
        </>}
      </> : <>
      {!rows.length && !adding ? children : <>
        <strong>{type.label}</strong>
        {duplicate && <p className="notice accounts-alert" data-level="warning" role="alert">{duplicate} {accountLink(accountProblem(rows,field,owner).index)}</p>}
        {stale && <div className="notice accounts-alert" data-level="warning" role="status">The saved list totals {money.format(listed)}. The saved balance is {money.format(amount)}. Choose which amount to keep. <strong>Keep total only</strong> removes the list.{' '}
          <button className="text-action" type="button" onClick={()=>apply(rows)}>Use listed total</button>
          <button className="text-action" type="button" onClick={clear}>Keep total only</button>
        </div>}
        {rows.map((row,index)=><fieldset key={index} data-account-index={index} disabled={stale}>
          <legend className={rows.length===1?'sr-only':undefined}>{rows.length===1?'Account':'Account '+(index+1)}</legend>
          <AccountName {...{row,rows,index,field,owner,apply}}/>
          <_MoneyInput label="Balance" value={row.amount} prefix="$" step={0.01} onChange={v=>{
            if (Number.isFinite(v) && v>=0 && Number.isSafeInteger(Math.round(v*100))) {
              const next=rows.map((r,i)=>i===index?{...r,amount:Math.round(v*100)/100}:r);
              if (!accountListError({accountList:{[field]:next}},owner)) apply(next);
            }
          }}/>
          <button className="text-action" type="button" disabled={adding} onClick={async()=>{
            if (await confirmAction('Remove “'+row.name+'” and its '+money.format(row.amount)+' balance from '+type.label+'?', 'Remove account'))
              apply(rows.filter((_,i)=>i!==index));
          }}>Remove</button>
        </fieldset>)}
        {rows.length>1 && !stale && !duplicate && <p><strong>Calculated total for {rows.length} accounts · <output>{money.format(listed)}</output></strong></p>}
        {adding ? <>
          <p className="notice" id={owner+'-'+field+'-help'}>
            {!rows.length && amount>0 ? 'Give this '+money.format(amount)+' account a nickname. The balance stays the same.' :
              'Name a separate account, then enter its balance. Use a nickname and leave out account numbers.'}
          </p>
          <label>Account name<input data-new-name="" value={pending} maxLength={80}
            aria-describedby={owner+'-'+field+'-help'+(issue?' '+owner+'-'+field+'-error':'')} aria-invalid={!!issue}
            onChange={event=>{setPending(event.target.value);setIssue('');}}
            onBlur={event=>{
              if (event.relatedTarget?.hasAttribute('data-cancel-name')) return;
              const moveToBalance=!event.relatedTarget && !document.documentElement.matches(':active');
              finishFieldEdit(()=>nameAccount(moveToBalance));
            }} onKeyDown={event=>{
              if (event.key==='Enter') {event.preventDefault();event.currentTarget.blur();}
              if (event.key==='Escape') cancel();
            }}/></label>
          {issue && <p id={owner+'-'+field+'-error'} role="alert" className="notice" data-level="problem">{issue}{' '}
            <button className="text-action" type="button" onClick={event=>revealSection(event.currentTarget.closest('[data-balance]').querySelector('[data-new-name]')?.closest('label'),true)}>Edit account name</button></p>}
        </> : !stale && !duplicate && <p className="notice">These accounts replace the combined balance.</p>}
      </>}
      {unnamed && !stale && <p role="status">Give each account a nickname or institution before adding another balance. {accountLink(unnamedIndex)}</p>}
      {!duplicate && <div className="flex flex-wrap items-center gap-4">
        {!stale && <button className="text-action" type="button" disabled={unnamed || adding} onClick={()=>!rows.length && amount>0?setMode('choose'):add()} aria-label={(rows.length || adding?'Add account':'List accounts by name')+' · '+type.label}>{rows.length || adding?'+ Add account':'List accounts by name'}</button>}
        {adding && <button className="text-action" type="button" data-cancel-name="" onClick={cancel}>Cancel</button>}
        {!!rows.length && !adding && !stale && <button className="text-action" type="button" onClick={clear}>Keep total only</button>}
      </div>}
      </>}
    </div>
  </div>;
}

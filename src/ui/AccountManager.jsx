import {useState} from 'react';
import {accountGroups, accountSum} from '../finance/accountList.js';
import {accountColor} from './accountPalette.js';
import {yearLabel} from './yearLabels.js';
import './AccountManager.css';

const dollars = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2});
const money = n => dollars.format(n);
export function AccountManager({inputs,results,onSetting,onYear,onPage,onGo}) {
  const [expanded,setExpanded] = useState([]);
  const sections = accountGroups(inputs);
  const total = sections.reduce((value,s)=>value+s.total,0);
  const groups = sections.flatMap(section=>section.groups);
  const conflicts = groups.filter(g=>g.stale);
  const id = g=>g.owner+'-'+g.field;
  const allOpen=groups.every(g=>expanded.includes(id(g)));
  const debt = (inputs.mode==='couple' ? inputs.couple.shared : inputs).creditCardDebt || 0;
  const first = results.yearlyData.find(row=>row.phase!=='accumulation');
  const edit = g=>g.section || g.field==='balanceInherited'
    ? onGo({tab:'settings',page:'special',section:g.section || 'Inherited retirement account / BCO'})
    : onSetting({owner:g.owner,fields:[g.field]});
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
    <p>Home equity, mortgages and other loans are separate. <button type="button" onClick={()=>onGo({tab:'property'})}>Review additional properties in Spending →</button></p>
    <div className="accounts-line">
      <p>Open a group to see its accounts. Edit balances and names in Balances and contributions. Manage inherited assets in Special situations.</p>
      <button type="button" onClick={()=>setExpanded(allOpen?[]:groups.map(id))}>{allOpen?'Collapse all':'Expand all'}</button>
    </div>
    {inputs.mode==='couple' && <p>Cash and brokerage balances are shared. Each person has separate retirement accounts and HSAs. Choose who inherits each retirement account in Special situations.</p>}
    {conflicts.map(g=>{
      const listed=accountSum(g.rows);
      const difference=listed-g.amount;
      return <div className="accounts-alert" key={id(g)} role="status">
        <div className="accounts-line">
          <b>Check {g.title} · {g.label}</b>
          <button type="button" onClick={()=>edit(g)}>Review difference →</button>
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
              onClick={()=>setExpanded(previous=>open?previous.filter(key=>key!==id(g)):[...previous,id(g)])}>
          <span aria-hidden="true">{open?'⌄':'›'}</span><i aria-hidden="true" style={{background:accountColor(g.series)}}/>
          {g.label}{g.stale && ' · Check total'}
        </button>
        <strong>{money(g.amount)}</strong>
        <button type="button" onClick={()=>edit(g)}>
          {g.section || g.field==='balanceInherited'?'Review inheritance':g.stale?'Review difference':g.amount?'Edit balance':'Enter balance'}
          <span className="sr-only"> · {title} · {g.label}</span>
        </button>
        <div id={id(g)} hidden={!open} className="accounts-listed">
          {total>0 && <p>{(g.amount/total*100).toLocaleString('en-US',{maximumFractionDigits:1})}% of {title.toLowerCase()} before debt</p>}
          {g.rows.length>0 ? <ul>{g.rows.map((row,i)=><li key={i}><span>{row.name}{row.institution && ' · '+row.institution}</span><b>{money(row.amount)}</b></li>)}</ul> :
            <p>{g.field==='balanceInherited'?'Check the contract and payment dates under Special situations.':g.amount?'You entered a combined balance. Choose Edit balance to list individual accounts.':'There are no accounts in this group yet.'}</p>}
          {g.stale && <p><b>Listed total {money(accountSum(g.rows))}</b> · Review both amounts before updating your plan.</p>}
          {g.hint && <p>{g.hint}</p>}
        </div>
      </div>;})}
    </section>)}
    <div className="accounts-actions">
      <button type="button" onClick={()=>onGo({tab:'settings',page:'special',section:'Inheritances'})}>Manage inheritances →</button>
      <button type="button" onClick={()=>onPage('taxes')}>Tax and account details →</button>
      {first && <button type="button" onClick={()=>onYear(first.year,'accounts')}>See projected accounts in {yearLabel(first.year,results)} →</button>}
    </div>
    <p>Accounts listed under one combined balance share the same growth, withdrawal and tax assumptions. Inheritances have their own dates and terms.</p>
  </section>;
}

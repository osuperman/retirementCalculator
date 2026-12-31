import {useState} from 'react';
import {accountGroups, accountSum} from '../finance/accountList.js';
import {accountSections} from './accountSections.js';
import {taxSettingsTitle} from './navigation.js';
import {PORTFOLIO_KEYS, accountColor, accountLabel} from './accountPalette.js';
import {dollars} from './moneyFormat.js';
import {yearLabel} from './yearLabels.js';
import './AccountManager.css';

const money = dollars.format;
const percent = new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:1});

function AccountMix({groups,total}) {
  const amounts = {};
  for (const {series,amount} of groups) amounts[series]=(amounts[series] || 0)+amount;
  const shares = PORTFOLIO_KEYS.filter(key=>amounts[key]>0).map(key=>({
    key, share:amounts[key]/total, color:accountColor(key),
  }));
  return <>
    <div className="accounts-bar" aria-hidden="true">
      {shares.map(({key,share,color})=><span key={key} style={{width:share*100+'%',background:color}} />)}
    </div>
    <ul className="accounts-key" aria-label="Share of all account balances by type">
      {shares.map(({key,share,color})=><li key={key}>
        <i aria-hidden="true" style={{background:color}} />
        <span>{accountLabel(key)}</span>
        <strong>{share<0.001?'Less than 0.1%':percent.format(share)}</strong>
      </li>)}
    </ul>
  </>;
}

const isInheritance = group => group.field==='balanceInherited' || !!group.section;
const accountDetails={
  balanceTaxable:['taxableBasisPct','Edit brokerage cost basis'],
  balanceTradIra:['tradIraBasis','Edit after-tax IRA contributions'],
  balanceRoth401k:['roth401kBasis','Edit Roth workplace contributions'],
  balanceRoth:['rothFirstContributionYear','Edit first Roth IRA year'],
};
function editLabel(group) {
  if (!isInheritance(group)) return group.stale?'Review difference':group.amount?'Edit balance':'Enter balance';
  if (group.rows.length>1) return 'Edit inheritances';
  return group.amount || group.rows.length ? 'Edit inheritance' : 'Add or edit';
}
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
  const edit = (g,index)=>{
    if (!isInheritance(g)) return onSetting({owner:g.owner,fields:[g.field],accountIndex:index});
    // Groups can mix an opening balance and dated entries with matching names.
    const row = g.rows.length===1 ? g.rows[0] : g.rows[index];
    let anchor;
    if (row?.inheritanceIndex!=null) anchor='[data-inheritance-index="'+row.inheritanceIndex+'"]';
    else if (row || !g.rows.length) anchor='.inherit-held';
    onGo({tab:'settings',page:'special',section:g.section || 'Inherited retirement account / BCO',anchor});
  };
  return <section className="accounts-view print:hidden" aria-label="Account balances">
    <div className="accounts-line">
      <h3>{accountSections.balances.title}</h3>
      <button className="text-action" type="button" onClick={()=>onGo({tab:'snapshots',anchor:'.balance-review'})}>Plan history → Update balances manually</button>
      <button className="text-action" type="button" onClick={()=>onGo({tab:'settings',page:'savings',section:accountSections.reserve.title})}>{accountSections.reserve.action} →</button>
    </div>
    <div className="accounts-summary">
      <p>Opening balances · {results.yearlyData.length ? yearLabel(results.yearlyData[0].year,results) : 'Start of the plan'}</p>
      <div className="accounts-change">
        <div>Account balances<strong>{money(total)}</strong></div>
        <div>Less credit card debt<strong>{money(debt)}</strong></div>
        <div>Starting portfolio value<strong>{money(total-debt)}</strong></div>
      </div>
      {total>0 && <AccountMix groups={groups} total={total} />}
    </div>
    <div className="accounts-list">
      <div className="accounts-line">
        <p>Open a group to see each account, or choose Edit balance to change its total.</p>
        <button className="text-action" type="button" onClick={()=>setExpanded(allOpen?[]:groups.map(id))}>{allOpen?'Collapse all':'Expand all'}</button>
      </div>
      {conflicts.map(g=>{
        const listed=accountSum(g.rows);
        const difference=listed-g.amount;
        return <div className="notice accounts-alert" data-level="warning" key={id(g)} role="status">
          <div className="accounts-line">
            <b>{g.title} · {g.label} balances differ</b>
            <button className="text-action" type="button" onClick={()=>edit(g)}>Review difference →</button>
          </div>
          The accounts you listed total {money(listed)}. That’s {money(Math.abs(difference))} {difference>0?'more':'less'} than the {money(g.amount)} used in your plan. Choose which total to keep.
        </div>;
      })}
      {sections.map(({title,owner,groups,total})=><section className="accounts-owner" key={owner}>
        <div className="accounts-line"><h4>{title}</h4><strong>{money(total)}</strong></div>
        {groups.map(g=>{
          const open=expanded.includes(id(g));
          const [field,action]=accountDetails[g.field] || [];
          return <div className={'accounts-group'+(g.stale?' accounts-alert':'')} key={g.field} data-account-group={id(g)}>
            <button type="button" className="accounts-toggle" aria-expanded={open} aria-controls={id(g)}
                  onClick={()=>setExpanded(previous=>open?previous.filter(key=>key!==id(g)):[...previous,id(g)])}>
              <i aria-hidden="true" style={{background:accountColor(g.series)}}/>
              {g.label}{g.stale && ' · Balances differ'}
            </button>
            <strong>{money(g.amount)}</strong>
            <button className="text-action" type="button" onClick={()=>edit(g)}>
              {editLabel(g)}
              <span className="sr-only"> · {title} · {g.label}</span>
            </button>
            <div id={id(g)} hidden={!open} className="accounts-listed">
              {total>0 && <p>{(g.amount/total*100).toLocaleString('en-US',{maximumFractionDigits:1})}% of {title.toLowerCase()} before debt</p>}
              {g.rows.length>0 ? <ul>{g.rows.map((row,i)=><li key={i}>
                <span>{row.name}{row.institution && ' · '+row.institution}</span><b>{money(row.amount)}</b>
                {!g.stale && g.rows.length>1 && <button className="text-action" type="button" onClick={()=>edit(g,i)}>
                  Edit<span className="sr-only"> {row.name}{row.institution && ' at '+row.institution} · {money(row.amount)} · {title}</span>
                </button>}
              </li>)}</ul> :
                <p>{g.field==='balanceInherited'?'Choose '+editLabel(g)+' to enter the account details and payment dates.':g.amount?'You entered a combined balance. Choose Edit balance to list individual accounts.':'There are no accounts in this group yet.'}</p>}
              {g.stale && <p><b>Listed total {money(accountSum(g.rows))}</b> · Review both amounts before updating your plan.</p>}
              {g.hint && <p>{g.hint}{field && <> <button type="button" className="text-action"
                onClick={()=>onSetting({owner,fields:[field]})}>{action}<span className="sr-only"> · {title}</span></button></>}</p>}
            </div>
          </div>;
        })}
      </section>)}
      <p>Home equity, mortgages and other loans are separate. <button className="text-action" type="button" onClick={()=>onGo({tab:'property'})}>Edit additional properties in Spending →</button></p>
      {inputs.mode==='couple' && <p>Cash and brokerage balances are shared. Each person has separate retirement accounts and HSAs. Choose who inherits each account in Inheritances &amp; other changes.</p>}
      <p>Accounts listed under one combined balance share the same growth, withdrawal and tax assumptions. Inheritances have their own dates and terms.</p>
      <div className="accounts-actions">
        <button className="text-action" type="button" onClick={()=>onGo({tab:'settings',page:'special',section:'Inheritances'})}>Manage inheritances →</button>
        <button className="text-action" type="button" onClick={()=>onPage('taxes')}>{taxSettingsTitle} →</button>
        {first && <button className="text-action" type="button" onClick={()=>onYear(first.year,'accounts')}>See projected accounts in {yearLabel(first.year,results)} →</button>}
      </div>
    </div>
  </section>;
}

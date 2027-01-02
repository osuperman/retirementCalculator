import {useState} from 'react';
import {accountGroups, accountShare, accountSum} from '../finance/accountList.js';
import {accountSections} from './accountSections.js';
import {ValueLine} from './SectionRow.jsx';
import {lowerFirst, taxSettingsTitle} from './navigation.js';
import {accountColor} from './accountPalette.js';
import {additionalSummary, personName, reserveSummary, workplaceSummary} from './sectionSummaries.js';
import {dollars} from './moneyFormat.js';
import {yearLabel} from './yearLabels.js';
import './AccountManager.css';

const money = dollars.format;
const percent = new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:1});

const shareText = share => share>0 && share<.001 ? 'Less than 0.1%' : percent.format(share);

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
  const couple = inputs.mode==='couple';
  const shared = couple ? inputs.couple.shared : inputs;
  const debt = shared.creditCardDebt || 0;
  const openSection = section=>()=>onGo({tab:'settings',page:'savings',section});
  const owners = couple ? ['primary','spouse'] : ['individual'];
  const named = (owner,title)=>couple ? personName(inputs,owner)+': '+lowerFirst(title) : title;
  // Same sentences as the sections on the editing tab.
  const rules = [
    ...owners.map(owner=>({
      title:named(owner,accountSections.workplace.title),
      ...workplaceSummary(couple ? inputs.couple[owner] : inputs),
      action:'Edit '+(couple ? personName(inputs,owner)+'’s ' : '')+'workplace contributions',
      go:()=>onSetting({owner,fields:['contrib401k']}),
    })),
    ...owners.map(owner=>({
      title:named(owner,'IRA and brokerage contributions'),
      ...additionalSummary(couple ? inputs.couple[owner] : inputs),
      action:'Edit '+(couple ? personName(inputs,owner)+'’s ' : '')+'additional contributions',
      go:openSection(named(owner,accountSections.additional.title)),
    })),
    {title:accountSections.reserve.title,...reserveSummary(shared),action:accountSections.reserve.action,go:openSection(accountSections.reserve.title)},
  ];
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
    <div className="accounts-summary">
      <p className="accounts-start"><span>Starting portfolio value</span><strong>{money(total-debt)}</strong>
        <span>Opening balances{results.yearlyData.length ? ', '+yearLabel(results.yearlyData[0].year,results) : ' at the start of the plan'}</span></p>
      <dl>
        <div><dt>Account balances</dt><dd>{money(total)}</dd></div>
        <div><dt>Less credit card debt</dt><dd>{money(debt)}</dd></div>
      </dl>
    </div>
    <div className="accounts-list">
      <div className="accounts-line">
        <h3>{accountSections.balances.title}</h3>
        <button className="text-action" type="button" onClick={()=>onGo({tab:'snapshots',anchor:'.balance-review'})}>Update balances in Plan history</button>
        <button className="text-action" type="button" onClick={()=>setExpanded(allOpen?[]:groups.map(id))}>{allOpen?'Collapse all':'Expand all'}</button>
      </div>
      {conflicts.map(g=>{
        const listed=accountSum(g.rows);
        const difference=listed-g.amount;
        return <div className="notice accounts-alert" data-level="warning" key={id(g)} role="status">
          <div className="accounts-line">
            <b>{g.title}: {g.label} balances differ</b>
            <button className="text-action" type="button" onClick={()=>edit(g)}>Review difference</button>
          </div>
          The accounts you listed total {money(listed)}. That’s {money(Math.abs(difference))} {difference>0?'more':'less'} than the {money(g.amount)} used in your plan. Choose which total to keep.
        </div>;
      })}
      {sections.map(({title,owner,groups,total:ownerTotal})=><section className="accounts-owner" key={owner} aria-label={title}>
        {couple && <h4>{title}</h4>}
        {groups.map(g=>{
          const open=expanded.includes(id(g));
          const [field,action]=accountDetails[g.field] || [];
          return <div className={'accounts-group'+(g.stale?' accounts-alert':'')} key={g.field} data-account-group={id(g)}>
            <button type="button" className="accounts-toggle" aria-expanded={open} aria-controls={id(g)}
                  onClick={()=>setExpanded(previous=>open?previous.filter(key=>key!==id(g)):[...previous,id(g)])}>
              {g.label}{g.stale && ' (balances differ)'}
            </button>
            <span className="accounts-share"><i aria-hidden="true"><b style={{width:accountShare(g.amount,total)*100+'%',background:accountColor(g.series)}}/></i>
              <span>{g.amount>0 && <>{shareText(accountShare(g.amount,total))}<span className="sr-only"> of all account balances</span></>}</span></span>
            <strong>{money(g.amount)}</strong>
            <button className="text-action" type="button" onClick={()=>edit(g)}>
              {editLabel(g)}
              <span className="sr-only">, {title}, {g.label}</span>
            </button>
            <div id={id(g)} hidden={!open} className="accounts-listed">
              {couple && ownerTotal>0 && <p>{(g.amount/ownerTotal*100).toLocaleString('en-US',{maximumFractionDigits:1})}% of {title.toLowerCase()} before debt</p>}
              {g.rows.length>0 ? <ul>{g.rows.map((row,i)=><li key={i}>
                <span>{row.name}{row.institution && ', '+row.institution}</span><b>{money(row.amount)}</b>
                {!g.stale && g.rows.length>1 && <button className="text-action" type="button" onClick={()=>edit(g,i)}>
                  Edit<span className="sr-only"> {row.name}{row.institution && ' at '+row.institution}, {money(row.amount)}, {title}</span>
                </button>}
              </li>)}</ul> :
                <p>{g.field==='balanceInherited'?'Choose '+editLabel(g)+' to enter the account details and payment dates.':g.amount?'You entered a combined balance. Choose Edit balance to list individual accounts.':'There are no accounts in this group yet.'}</p>}
              {g.stale && <p><b>Listed total {money(accountSum(g.rows))}</b>. Review both amounts before updating your plan.</p>}
              {g.hint && <p>{g.hint}{field && <> <button type="button" className="text-action"
                onClick={()=>onSetting({owner,fields:[field]})}>{action}<span className="sr-only">, {title}</span></button></>}</p>}
            </div>
          </div>;
        })}
        <p className="accounts-total"><span>{couple ? title : 'Total'}</span><strong>{money(ownerTotal)}</strong></p>
      </section>)}
      <section className="accounts-rules">
        <h3>Contributions and withdrawal order</h3>
        <dl>{rules.map(({title,value,detail,amount,detailAmount,role,action,go})=><div key={title}>
          <dt>{title}</dt><dd><strong><ValueLine text={value} amount={amount} role={role}/></strong>{detail && <span><ValueLine text={detail} amount={detailAmount} role={role}/></span>}</dd>
          <dd><button className="text-action" type="button" onClick={go}>{action}</button></dd>
        </div>)}</dl>
      </section>
      <p>Home equity, mortgages and other loans are separate. <button className="text-action" type="button" onClick={()=>onGo({tab:'property'})}>Edit additional properties in Spending</button></p>
      {couple && <p>Cash and brokerage balances are shared. Each person has separate retirement accounts and HSAs. Choose who inherits each account in Inheritances &amp; other changes.</p>}
      <p>Accounts listed under one combined balance share the same growth, withdrawal and tax assumptions. Inheritances have their own dates and terms.</p>
      <div className="accounts-actions">
        <button className="text-action" type="button" onClick={()=>onGo({tab:'settings',page:'special',section:'Inheritances'})}>Manage inheritances</button>
        <button className="text-action" type="button" onClick={()=>onPage('taxes')}>{taxSettingsTitle}</button>
        {first && <button className="text-action" type="button" onClick={()=>onYear(first.year,'accounts')}>See projected accounts in {yearLabel(first.year,results)}</button>}
      </div>
    </div>
  </section>;
}

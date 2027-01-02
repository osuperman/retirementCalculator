import { confirmAction } from './confirmAction.js';
import { inheritanceConflict } from '../finance/entryConflicts.js';
import { useId, useState } from 'react';
import { computeShortfallInfo, fmtMoneyFull, simulatePlan } from '../finance/engine.js';
import { expectsInheritance, inheritanceScenario, inheritanceTypes, invalidNyExclusion, missingInheritanceAmount, newInheritance, nyInheritedLimit, pendingInheritance } from '../finance/inheritances.js';
import { ageLabel, yearLabel } from './yearLabels.js';
import { accountLabel } from './accountPalette.js';
import { Dialog } from './Dialog.jsx';
import { SectionRow } from './SectionRow.jsx';
import { revealSection } from './revealSection.js';
import './InheritanceList.css';
import { continuationChoices, firstFundedRetirement } from './inheritance.js';
import { inheritanceShare, inheritanceSummary } from './sectionSummaries.js';

const choices = labels=>Object.entries(labels).map(([value,label])=>({value,label}));
const destinations = {cash:accountLabel('cash'),taxable:accountLabel('taxable')};
const accountSection='Inherited retirement account / BCO';

// The inheritance validator decides whether the item counts. Route its
// message inside this entry, even when another inheritance has the same name.
const inheritanceFields=[
  ['Enter an amount','inheritanceAmount','Enter amount'],
  ['Enter a share','share','Edit share'],
  ['Enter a receipt date','date','Edit receipt date'],
  ['Enter a date of death','death','Edit date of death'],
  ['Enter a sale date','sale','Edit sale date'],
  ['Enter the original owner','birth','Edit birth date'],
  ['Check the contract deadline','deadline','Edit deadline'],
  ['Receipt falls after','date','Check receipt date'],
  ['Enter the annual payment','annual','Enter annual payment'],
  ['Enter your annual New York','nyExclusionLimit','Edit exclusion'],
];

export function InheritanceWarning({plan,onReview}) {
  const missing=plan.inheritances?.filter(missingInheritanceAmount);
  if (!missing?.length) return null;
  const [entry]=missing;
  return <div className="notice preview-note inherit-warning" data-level="warning" role="status">
    <span>{missing.length===1
      ? <><strong>Missing inheritance amount.</strong> Your projection leaves out “{entry.name.trim() || inheritanceTypes[entry.kind]}” until you enter an amount above $0.</>
      : <><strong>Missing inheritance amounts.</strong> Your projection leaves out {missing.length} selected inheritances with no amount.</>}</span>
    <button type="button" className="text-action" onClick={onReview}>{missing.length===1?'Review inheritance':'Review first missing amount'}</button>
  </div>;
}

function Comparison({inputs,plan}) {
  const [open,setOpen]=useState(false);
  const [preview,showPreview]=useState(null);
  if (!expectsInheritance(plan)) return null;
  const owners=inputs.mode==='couple'?['primary','spouse']:['individual'];
  const earlier=preview?.source===inputs?preview.rows:null;
  const scenarios=['Current plan','No future inheritances','5 years later','10 years later'].map((label,i)=>{
    const budget=i?{...plan,...inheritanceScenario(plan,(i-1)*5)}:plan;
    return {label,scenario:inputs.mode==='couple'?{...inputs,couple:{...inputs.couple,shared:budget}}:budget};
  });
  return <div className="inherit-compare">
    <button type="button" className="secondary-action" data-collapse-on-visit aria-expanded={open} onClick={()=>setOpen(!open)}>
      {open?'Hide comparison':'Compare with and without future inheritances'}
    </button>
    {open && <>
      <p className="notice">Future dollars over the full plan. We keep assets received before the plan starts. Delays move the expected death, receipt, contract deadline and sale together. Retirement dates stay the same.</p>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Inheritance comparison">
        <table><thead><tr><th>Scenario</th><th>First year with a shortfall</th><th>Ending portfolio value</th><th>Income taxes</th><th>Total account withdrawals</th></tr></thead>
          <tbody>{scenarios.map(({label,scenario})=>{
            const result=simulatePlan(scenario);
            const gap=computeShortfallInfo(result).firstShortfallYear;
            const sum=fn=>fmtMoneyFull(result.yearlyData.reduce((a,r)=>a+fn(r),0));
            return <tr key={label}><th scope="row">{label}</th>{result.summary.calculationValid===false?
              <td colSpan={4}>{result.summary.blockers?.[0]?.message || result.summary.modelNotices?.[0] ||
                'We couldn’t compare this option. Check the inheritance dates and amounts, then try again.'}</td>:<>
                <td>{gap?yearLabel(gap,result):'None projected'}</td><td>{fmtMoneyFull(result.summary.portfolioAtEnd)}</td>
                <td>{sum(r=>r.fullYearTax??r.tax)}</td><td>{sum(r=>r.grossWithdrawal)}</td>
              </>}</tr>;
          })}</tbody>
        </table>
      </div>
      <p className="notice">Withdrawals include money you draw from cash. We count payments from additional inherited accounts as deposits when they reach cash.</p>
      <button type="button" className="primary-action" onClick={()=>showPreview({source:inputs,rows:scenarios.map(({scenario,label})=>({
        label,ages:owners.map(owner=>firstFundedRetirement(scenario,owner)),
      }))})}>Test earlier retirement ages</button>
      {earlier && <div role="status">
        <p className="notice">First age from your current age through your planned retirement age that covers projected expenses. This uses expected returns. For couples, we change one retirement age at a time.</p>
        {earlier.map(({label,ages})=><p key={label}><strong>{label}</strong>: {ages.map((a,i)=>owners.length===1?a:
          (inputs.couple[owners[i]].name||['Primary','Spouse'][i])+' '+a).join(' / ')}</p>)}
      </div>}
    </>}
  </div>;
}

function EventFields({entry:e,save,calendar,plan,start,controls,issue,statusId,correction}) {
  const {NumberInput,TextInput,SelectInput}=controls;
  const update=key=>value=>{
    const next={...e,[key]:value};
    // A nonqualified annuity has no exclusion field to correct.
    if (key==='account' && value==='annuity' && invalidNyExclusion(e.nyExclusionLimit))
      delete next.nyExclusionLimit;
    save(next);
  };
  const amount=(key,label,hint,percent=false)=> <NumberInput label={label} value={e[key]} nullable={key==='basis'}
    review={key==='amount' && missingInheritanceAmount(e) ? {field:'inheritanceAmount',noteId:statusId} :
      key===correction ? {field:key,noteId:statusId} : undefined}
    prefix={percent?undefined:'$'} suffix={percent?'%':undefined} step={percent?0.1:100}
    onChange={v=>update(key)(v==null?null:Math.min(percent?100:1e12,Math.max(key==='rate'?-100:0,v)))} hint={hint}/>;
  const select=(key,label,options,hint)=> <SelectInput label={label} value={e[key]} onChange={update(key)}
    options={Array.isArray(options)?options:choices(options)} hint={hint}/>;
  const date=(key,label)=><label data-inheritance-date={key} className="inherit-date">{label}
    <input type="date" min="1800-01-01" max="2450-12-31" value={e[key]} aria-describedby={correction===key?statusId:undefined}
      onChange={event=>update(key)(event.target.value)}/>
    {e[key] && Number(e[key].slice(0,4))>=start && <small>{ageLabel(Number(e[key].slice(0,4)),calendar)}</small>}
  </label>;
  const property=e.kind==='property', retirement=e.kind==='retirement', cash=e.kind==='cash';
  const sell=e.kind==='stocks' || (property && e.action==='sell');
  const past=e.date && Number(e.date.slice(0,4))<start;
  return <>
    <div className="inherit-fields" data-review-owner={calendar.mode==='couple'?'shared':'individual'}>
      <TextInput label="Name (optional)" value={e.name} onChange={update('name')}/>
      {date('date','Date you receive it')}
      {cash && select('destination','Where should the money go?',destinations)}
      {amount('amount',cash?'Cash after costs and taxes':past?'Value at the start of the plan':'Value when received','Enter the full amount before splitting it.')}
      {amount('share','Your share',undefined,true)}
      {!cash && date('death','Date the original owner died')}
      {property && <>
        {select('action','What will you do with the property?',{sell:'Sell it',rent:'Rent it out',keep:'Keep it'})}
        {amount('mortgage','Mortgage balance','Use the expected payoff for a sale. We hold this balance fixed.')}
        {e.action==='rent' && amount('rent','Annual net rent before tax','Enter the full property’s rent after expenses. We count your share as taxable income.')}
      </>}
      {(property || e.kind==='stocks') && <>
        {amount('rate',property?'Annual property value change':'Annual investment return','We apply this fixed rate for each month held, up to the month before sale.',true)}
        {amount('basis','Value at death or adjusted tax basis','Use the full basis. If blank, we use the value you entered above.')}
      </>}
      {sell && <>
        {date('sale','Planned sale date')}
        {amount('costs','Selling expenses','Enter costs for the whole sale. We apply your share.')}
      </>}
      {sell && select('destination','Where should the money go?',destinations)}
      {retirement && <>
        {select('continuation','Beneficiary arrangement',continuationChoices,'Check your contract for fees and deadlines, including any BCO terms.')}
        {select('account','Type of account',{ira:'Traditional IRA','403b':'403(b)',workplace:'Other pre-tax workplace account',annuity:'Nonqualified annuity'})}
        {calendar.mode==='couple' && select('owner','Who inherits it?',{primary:calendar.couple.primary.name||'Primary',spouse:calendar.couple.spouse.name||'Spouse'})}
        {date('birth','Original owner’s birth date')}
        {select('relationship','Relationship to the original owner',{spouse:'Spouse',nonSpouse:'Someone else'})}
        {e.account!=='annuity' && <>
          {select('payout','Required payments',{tenYear:'Empty within 10 years',lifeExpectancy:'Life expectancy payments'},'Confirm the payout rule with the provider.')}
          {select('status','Had required withdrawals started?',{auto:'Estimate from birth and death years',beforeRbd:'Before the required start date',onOrAfterRbd:'On or after the required start date'})}
          <NumberInput label="Your annual New York exclusion for this account" prefix="$" min={0} max={20000}
            step="any" nullable value={e.nyExclusionLimit ?? (nyInheritedLimit(plan,e) || null)}
            review={invalidNyExclusion(e.nyExclusionLimit) ? {field:'nyExclusionLimit',noteId:statusId} : undefined}
            error={invalidNyExclusion(e.nyExclusionLimit) ? 'Enter your annual share from $0 to $20,000.' : undefined}
            onChange={value=>update('nyExclusionLimit')(value == null ? 0 : value)}
            hint="Enter only the amount you confirmed qualifies, up to $20,000. Divide the limit among accounts and beneficiaries. Use $0 if unsure. We start when the original owner would have reached 59½."/>
        </>}
        {date('deadline','Contract deadline (optional)')}
        {e.account==='annuity' && amount('basis','After-tax contributions','We tax growth first. Blank means no after-tax contributions.')}
        {amount('annual','Annual withdrawal from your share',e.account==='annuity'?'Enter the payment from the contract.':'Leave at $0 to take only required payments.')}
        {amount('minimum','Minimum partial withdrawal')}
        {amount('fee','Withdrawal fee','Enter 0 if waived. We subtract the fee from each payment.',true)}
      </>}
    </div>
    {retirement && <p className="notice">We use your plan’s investment returns. Only scheduled payments move to cash. {e.account==='annuity'
      ? 'We use the payments and deadline you enter for this annuity. Check them with the provider.'
      : 'We use calendar years for required payments and the earlier of any contract or 10-year deadline.'}</p>}
    {property && <p className="notice">Property stays outside your portfolio until sale. Enter any separate carrying costs in your budget.</p>}
    {sell && <p className="notice">We estimate tax on positive long-term gains after selling expenses. We leave out loss deductions, depreciation and special exclusions. The mortgage reduces proceeds, not the taxable gain.</p>}
    {e.included && !issue && <p className="cash-deposit">
      Your share is {fmtMoneyFull(inheritanceShare(e))}{past?' at the start of the plan.':' on '+e.date+'.'}
    </p>}
  </>;
}

// A row with the inheritance's value. Its details open on a separate screen.
export function InheritanceEntry({index, title, children, onRemove, ...row}) {
  const [open,setOpen]=useState(false);
  const id=useId();
  const close=()=>setOpen(false);
  return <div className="fold">
    <SectionRow as="button" type="button" aria-haspopup="dialog" aria-controls={id} title={title} {...row} onClick={()=>setOpen(true)}/>
    <Dialog id={id} open={open} title={title} onClose={close}>
      <div data-inheritance-index={index} className={index==null?'inherit-held':undefined}>
        {children}
        <div className="dialog-actions">
          {onRemove && <button type="button" className="secondary-action destructive-action" onClick={async({currentTarget})=>{
            const section=currentTarget.closest('.list-section');
            if (!await confirmAction('Remove “'+title+'” from this plan? Other inheritances will stay.')) return;
            close();
            onRemove();
            requestAnimationFrame(()=>revealSection(section));
          }}>Remove inheritance</button>}
          <button type="button" className="primary-action" onClick={close}>Done</button>
        </div>
      </div>
    </Dialog>
  </div>;
}

export function InheritanceList({plan,calendar,change,start,end,controls,Section:_Section,heldAccount}) {
  const [kind,setKind]=useState('cash');
  const statusId=useId(), noteId=useId();
  const entries=plan.inheritances??[];
  const conflict=inheritanceConflict(plan);
  const {SelectInput}=controls;
  const set=change('inheritances');
  function add(type) {
    set([...entries,newInheritance(type)]);
    // Retirement accounts are listed in their own section. Show it first, or the new screen stays hidden.
    if (type==='retirement') document.querySelector('[data-section-row="'+accountSection+'"]:not([aria-current])')?.click();
    requestAnimationFrame(()=>revealSection(document.querySelector('[data-inheritance-index="'+entries.length+'"]')));
  }
  const renderEntries=retirement=>entries.map((e,index)=>{
          if ((e.kind==='retirement')!==retirement) return null;
          const label=e.name || inheritanceTypes[e.kind];
          const issue=conflict?.index===index ? conflict.message : pendingInheritance(e,start,end);
          const [,correction,action]=e.included && issue && inheritanceFields.find(([prefix])=>issue.startsWith(prefix)) || [];
          const save=next=>set(entries.map((item,i)=>i===index?next:item));
          const year=Number(e.date.slice(0,4));
          const date=new Date(e.date);
          const available=year+(e.date.endsWith('-01-01')?0:1);
          const status=!e.included ? 'Excluded from this plan. Your details stay here.'
            : issue ? 'Not counted yet. '+issue : 'Included in your plan';
          const missing=missingInheritanceAmount(e);
          return <div key={index} className="inherit-item">
            <InheritanceEntry index={index} title={label} onRemove={()=>set(entries.filter((_,i)=>i!==index))}
              description={[inheritanceTypes[e.kind]!==label && inheritanceTypes[e.kind],
                e.kind==='cash' && e.destination==='taxable' && 'Goes to '+destinations.taxable,
                e.kind==='cash' && !issue && e.included && 'Can pay bills from January '+available].filter(Boolean).join('. ')}
              value={e.amount>0 ? fmtMoneyFull(inheritanceShare(e)) : 'Not entered'}
              {...(e.kind==='cash' && {amount:inheritanceShare(e),role:'in'})}
              detail={isNaN(date) ? 'Date not entered'
                : [date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}),
                  year>=start && ageLabel(year,calendar).toLowerCase()].filter(Boolean).join(', ')}>
              <p id={noteId+index} role="status" className="notice" data-level={e.included && issue ? 'warning' : undefined}>{status}</p>
              <EventFields {...{calendar,plan,start,controls,issue,save,correction}} entry={e} statusId={noteId+index}/>
            </InheritanceEntry>
            <div className={'inherit-inclusion'+(missing?' inherit-warning':'')}>
              <label>
                <input type="checkbox" checked={e.included} aria-describedby={statusId+index}
                  onChange={event=>save({...e,included:event.target.checked})}/>
                <span>Include in calculations<span className="sr-only">, {label} {index+1}</span></span>
              </label>
              <span id={statusId+index} role="status" className={e.included && issue ? 'inherit-pending' : ''}>{status}</span>
              {e.included && issue && <button type="button" className="text-action" aria-label={(action || 'Review details')+', '+label+' '+(index+1)}
                onClick={event=>{
                  const entry=event.currentTarget.closest('.inherit-item').querySelector('[data-inheritance-index]');
                  const target=correction && entry.querySelector('[data-inheritance-date="'+correction+'"],[data-review-field="'+correction+'"]');
                  revealSection(target || entry,true);
                }}>{action || 'Review details'}</button>}
            </div>
          </div>;
        });
  return <>
    <_Section title="Inheritances" {...inheritanceSummary(plan, calendar)}>
      <div className="inherit-list">
        <p>Add each inheritance once. Leave out money already in your other accounts. Use future dollars for expected amounts.</p>
        <p className="notice">January 1 deposits can pay bills that year. Later deposits appear at year-end and can pay bills starting the following January.</p>
        {renderEntries(false)}
        <div className="inherit-add">
          <SelectInput label="Type of inheritance" value={kind} onChange={setKind} options={choices(inheritanceTypes)}/>
          <button type="button" className="secondary-action" onClick={()=>add(kind)}>+ Add inheritance</button>
        </div>
        <Comparison inputs={calendar} plan={plan}/>
      </div>
    </_Section>
    <_Section title={accountSection} {...inheritanceSummary(plan, calendar, true)}>
      <div className="inherit-list">
        <p>Enter each inherited retirement account here. For a Beneficiary Continuation Option (BCO), select it under Beneficiary arrangement.</p>
        {heldAccount}
        {renderEntries(true)}
        <button type="button" className="secondary-action" onClick={()=>add('retirement')}>+ Add inherited retirement account / BCO</button>
      </div>
    </_Section>
  </>;
}

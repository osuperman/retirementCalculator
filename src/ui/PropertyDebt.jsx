import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { computeShortfallInfo, getDisplayInputs, simulatePlan } from '../finance/engine.js';
import { mortgageYear, propertyDebtError, propertyDebtPlan, propertyDebtYear, propertyHousehold } from '../finance/propertyDebt.js';
import { COST_SECTIONS, spendingSections } from './navigation.js';
import { homeSaleFor } from './homeSale.js';
import { SaleNotice } from './HomeSale.jsx';
import { OptionChart } from './OptionChart.jsx';
import { propertyMilestones } from './propertyMilestones.js';
import { ageLabel, yearInText, yearLabel } from './yearLabels.js';
import { moneyRole } from './moneyRoles.js';
import { Dialog } from './Dialog.jsx';
import { Fold } from './SectionRow.jsx';
import './PropertyDebt.css';
import {loanTimeline,borrowers,loanKinds,loanYearDetail,isCommitment} from '../finance/loanSchedule.js';
import {DebtSummary,MonthlyPayments,PayoffOptions} from './DebtSummary.jsx';
import {debtConflict,inheritanceConflict,isCard} from '../finance/entryConflicts.js';
import {inputError} from '../finance/inputValidation.js';

const amount=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const money=n=>Number.isFinite(n)?amount.format(n):'—';
const payment=n=><span data-money={moneyRole(n,'out')}>{money(n)}</span>;
const initialLoan={name:'',startYear:null,balance:0,apr:0,months:0};
const initialHome={...initialLoan,value:'',growth:0,annualCosts:0,annualRent:0,saleYear:null,saleCostRate:0};
const empty={properties:[],debts:[]};
const rateFields=['apr','growth','saleCostRate','incomeShare','incomeGrowth','newRate'];
const monthly=item=>mortgageYear(item.balance,item.apr,item.months,0,1).payment;
const asPercent=value=>Number((value*100).toPrecision(12));

// Native form validation already focuses single-field errors. These are
// the additional checks that depend on multiple entries.
const corrections=[
  [/distinct names|a name\.|different name|different names|separate loans|separate inheritances/i,'name','Edit name'],
  [/purchase loan above the purchase price/,'balance','Edit amount financed'],
  [/sale year after purchase/,'saleYear','Edit sale year'],
  [/monthly payment at least as high/,'payment','Edit monthly payment'],
  [/months you expect to borrow/,'drawMonths','Enter borrowing period'],
  [/new interest rate/,'newRate','Enter new rate'],
  [/annual income for the payment/,'income','Enter annual income'],
];

export function EntryDialog({list,index,data,first,last,plan,onAccept,onClose,initialPurchase,returnTo}) {
  const property=list==='properties';
  const original=data[list][index];
  const [draft,setDraft]=useState(()=>{
    const item=property?(original||{...initialHome,...initialPurchase}):{...initialLoan,balance:'',months:'',kind:original?'Other':'',borrower:'Me',...original};
    if(isCommitment(item.kind)) item.payment=item.payment||item.balance/item.months;
    if(item.incomeShare) item.incomeBased=true;
    return Object.fromEntries(Object.entries(item).map(([key,value])=>[key,rateFields.includes(key)?asPercent(value):value]));
  });
  const [issue,setIssue]=useState('');
  const errorId=useId();
  const [,correction,action]=corrections.find(([match])=>match.test(issue)) || [];
  const review=key=>({'data-loan-field':key,...(correction===key && {'aria-invalid':true,'aria-describedby':errorId})});
  const dialog=useRef(null);
  useEffect(()=>{dialog.current.querySelector('input,select').focus();},[]);
  const value=key=>{
    if (key==='name') return draft.name.trim();
    if (property && ['balance','annualCosts','annualRent'].includes(key) && draft[key]==='') return 0;
    if (key==='kind'||key==='borrower') return draft[key];
    if (draft[key]==='' || draft[key]==null) return key.endsWith('Year')?null:undefined;
    return Number(draft[key])/(rateFields.includes(key)?100:1);
  };
  const kind=draft.kind;
  const fixed=isCommitment(kind);
  const lease=kind==='Car lease';
  const purchase=kind==='Buy now, pay later';
  const student=['Student loan','Parent PLUS loan'].includes(kind);
  const card=kind==='Credit card';
  const workplace=kind==='401(k) loan';
  const reverse=kind==='Reverse mortgage';
  const creditLine=['Home equity line of credit','Margin loan'].includes(kind);
  const variable=creditLine||student||card||reverse||['Business loan','Adjustable-rate mortgage'].includes(kind);
  const interestOnly=creditLine||['Business loan','Balloon loan','Adjustable-rate mortgage'].includes(kind);
  const currentOnly=workplace||card||['Tax debt','Medical bill'].includes(kind);
  const incomeBased=student && draft.incomeBased;
  const keys=['kind','borrower','name','months'];
  if(!currentOnly) keys.push('startYear');
  if(!fixed) keys.push('balance');
  if(!fixed&&!purchase) keys.push('apr');
  if(lease) keys.push('finalCost');
  if(!purchase&&!reverse&&!incomeBased) keys.push('payment');
  if(!fixed&&!purchase&&!reverse) keys.push('extra','payoff');
  if(card||creditLine) keys.push('minimum');
  if(variable) keys.push('changeMonth','newRate');
  if(creditLine||reverse) keys.push('draw','drawMonths');
  if(interestOnly) keys.push('interestOnly');
  if(student) keys.push('defer','forgive');
  if(incomeBased) keys.push('income','incomeShare','incomeGrowth');
  if(workplace) keys.push('exitMonth');
  if(kind==='Tax debt'||card) keys.push('fees');
  const row=Object.fromEntries((property?Object.keys(draft):keys).map(key=>[key,value(key)]).filter(([,v])=>v!==undefined));
  if(currentOnly) row.startYear=null;
  if(fixed||purchase) row.apr=0;
  if(fixed) row.balance=row.payment*row.months;
  const changeKind=kind=>{
    setIssue('');
    setDraft({...initialLoan,name:draft.name,borrower:'Me',kind,balance:'',months:''});
  };
  const field=(key,label,extra={})=><label>{label}<input {...review(key)} type="number" min={0} step="any"
    value={property && label.includes('($)') && draft[key]===0 ? '' : draft[key] ?? ''} onChange={e=>{setIssue('');setDraft({...draft,[key]:e.target.value});}} required {...extra}/>
    {key.endsWith('Year') && Number.isInteger(row[key]) && row[key]>=first && row[key]<=last &&
      <span aria-live="polite">{ageLabel(row[key],plan)}</span>}
  </label>;
  function accept(e) {
    e.preventDefault();
    const next={...data,[list]:[...data[list]]};
    next[list][index]=row;
    const household=propertyHousehold(plan);
    const error=propertyDebtError(next) || debtConflict(household,next) ||
      inheritanceConflict({...household,propertyDebt:next})?.message;
    if (error) setIssue(error);
    else onAccept(next);
  }
  const pastStart=original?.startYear!=null && original.startYear<first;
  const optional=(key,label,extra)=>field(key,label,{required:false,placeholder:'Optional',...extra});
  const month=(key,label)=>optional(key,label,{step:1,min:1,max:row.months||600});
  const select=(key,label,options)=><label>{label}<select required value={draft[key]} onChange={e=>key==='kind'?changeKind(e.target.value):setDraft({...draft,[key]:e.target.value})}>
    {key==='kind' && <option disabled value="">Choose a type</option>}
    {options.map(o=><option key={o} disabled={o==='Credit card' && propertyHousehold(plan).creditCardDebt>0}>{o==='Medical bill'?'Unpaid medical debt':o==='Other'?'Other loan':o}</option>)}</select></label>;
  const preview=!property && !propertyDebtError({properties:[],debts:[row]})?loanTimeline({debts:[row]},first)[0].months:null;
  const subject=property?'property':!kind||kind==='Other'?'a debt or payment':kind==='Parent PLUS loan'?kind:kind.toLowerCase();
  return <Dialog form className="pd-dialog" title={(original?'Edit ':'Add ')+subject} onClose={onClose}>
    <form onSubmit={accept} ref={dialog}>
      {property && <p>Give the property a name you’ll recognize in your saved plans and exports.</p>}
      {!property && select('kind','Debt type',loanKinds)}
      {!property && propertyHousehold(plan).creditCardDebt>0 && <p>To list cards separately, clear the combined balance in {spendingSections.debts} first.</p>}
      {(property||kind) && <>
      <div className="pd-fields">
        {!property && plan.mode==='couple' && select('borrower',fixed?'Who pays?':'Who owes it?',workplace?borrowers.slice(0,2):borrowers)}
        <label>Name<input {...review('name')} required type="text" maxLength={80} value={draft.name} onChange={e=>{setIssue('');setDraft({...draft,name:e.target.value});}}/></label>
        {!currentOnly && field('startYear',property?'Purchase year':fixed?'First payment year':purchase?'Purchase year':'Loan start year',{min:pastStart?original.startYear:first,max:Math.max(last,original?.startYear ?? 0),step:1,placeholder:initialPurchase?'':'Already started',required:!!initialPurchase})}
      </div>
      {!currentOnly && <p>{initialPurchase?'The purchase takes place in January.':<>Leave the year blank if {property?'you already own the property':'payments have already started'}. A future start is in January.</>}</p>}
      {property && <>
        <div className="pd-fields">
          {field('value',row.startYear==null?'Current property value ($)':'Purchase price in that year ($)',{min:.01})}
          {field('growth','Annual value change (%)',{min:-100,max:100})}
          {optional('annualCosts','Annual ownership costs ($)')}
          {optional('annualRent','Annual rent after taxes ($)')}
          {field('saleYear','Sale year',{min:Math.min(first,original?.saleYear ?? first),max:Math.max(last,original?.saleYear ?? 0),step:1,placeholder:'Keep property',required:false})}
          {field('saleCostRate','Sale fees and taxes (% of price)',{max:100})}
        </div>
        <p>Enter ownership costs and rent at today’s prices. Exclude the mortgage payment from costs. Enter rent after tax but before the costs above.</p>
        <h4>Mortgage</h4>
      </>}
      <div className="pd-fields">
        {fixed?field('payment',lease?'Monthly lease payment ($)':'Monthly '+kind.toLowerCase()+' payment ($)',{min:.01}):
          field('balance',purchase?'Remaining purchase amount including fees ($)':card?'Card balance ($)':row.startYear==null?'Current balance ($)':'Amount financed ($)',{min:property?0:.01,required:!property})}
        {!fixed&&!purchase && field('apr',variable?'Starting annual interest (%)':'Annual interest (%)',{max:100})}
        {field('months',purchase?'Monthly installments left':card?'Target months to pay off':reverse?'Months until payoff':fixed?'Number of monthly payments':row.startYear==null?'Months remaining':'Loan term in months',{step:1,min:property&&!row.balance?0:1,max:600})}
        {lease && optional('finalCost','Buyout or replacement at lease end ($)')}
      </div>
      {fixed && <p>We include these payments in spending and leave them out of debt balances.</p>}
      {purchase && <p>We divide the remaining amount into equal monthly payments. For more frequent installments, enter the number of months they cover.</p>}
      {student && <label>Repayment method<select value={incomeBased?'income':'regular'} onChange={e=>setDraft({...draft,incomeBased:e.target.value==='income'})}>
        <option value="regular">Regular monthly payments</option><option value="income">Estimate from income</option>
      </select></label>}
      {!property&&!fixed&&!purchase && <>
        <div className="pd-fields">
          {keys.includes('payment') && (kind==='Balloon loan'?field('payment','Payment before the final balance ($)'):optional('payment',workplace?'Monthly payroll repayment ($)':'Actual monthly payment ($)'))}
          {keys.includes('minimum') && optional('minimum','Minimum each month ($)')}
          {keys.includes('fees') && optional('fees',card?'Monthly card fees ($)':'Monthly penalties and fees ($)')}
          {keys.includes('extra') && optional('extra','Extra principal each month ($)')}
          {keys.includes('payoff') && month('payoff','Pay off in month number')}
          {workplace && month('exitMonth','Pay in full when employment ends in month')}
          {incomeBased && <>
            {field('income','Annual income for repayment ($)',{min:.01})}
            {field('incomeShare','Share of income for payments (%)',{min:.01,max:100})}
            {optional('incomeGrowth','Annual income growth (%)',{max:100})}
          </>}
          {student && month('defer','Months without regular payments')}
          {student && month('forgive','Assume forgiveness in month')}
          {interestOnly && month('interestOnly','Pay interest only through month')}
          {(creditLine||reverse) && <>
            {optional('draw','Additional borrowing each month ($)')}
            {month('drawMonths','Borrow through month')}
          </>}
          {variable && <>
            {month('changeMonth','Change rate in month')}
            {optional('newRate','New annual rate (%)',{max:100})}
          </>}
        </div>
        {workplace && <p>Exclude the loan from your workplace account balance. We treat payroll payments as after-tax bills and return them to the borrower’s pre-tax account at year-end in fully funded years. We don’t model default taxes.</p>}
        {student && <p>Interest builds up during a pause. Forgiveness clears the balance before that month’s payment. Use your own estimates for eligibility and payments. We don’t calculate forgiveness taxes.</p>}
        {card && <p>We count each listed card separately and assume no new purchases.</p>}
        {(creditLine||reverse) && <p>Draws add to what you owe. We assume you spend them immediately outside your budget.</p>}
        {reverse && <p>Interest builds up until the payoff month. Keep this payoff out of any separate home sale deduction.</p>}
        <p>{keys.includes('payment') && kind!=='Balloon loan' && 'Leave the payment blank to calculate it. '}Count from 1 for the first month. Any balance left comes due in the last month.</p>
      </>}
      <p>{property?'Monthly payment':fixed?'Total scheduled payments':purchase?'Monthly installment':reverse?'Estimated payoff':'First payment before shared extra payments'} <strong>{payment(property?monthly(row):fixed?row.balance+(row.finalCost||0):reverse?preview?.at(-1)?.payment:preview?.[0]?.payment)}</strong>
        {preview && !fixed && !purchase && !reverse && <>. Last payment or discharge {payment(preview.at(-1)?.payment)} in month {preview.length}</>}
        {property && row.startYear!=null && <>. Cash at purchase <strong>{payment(row.value-row.balance)}</strong></>}</p>
      </>}
      {issue && <p id={errorId} role="alert" className="notice" data-level="problem">{correction==='newRate' ? 'The rate change for '+row.name+' needs a new interest rate.' : issue} {correction && <button type="button" className="text-action"
        onClick={()=>dialog.current.querySelector('[data-loan-field="'+correction+'"]')?.focus()}>{action}</button>}</p>}
      <div className="dialog-actions">
        <button type="button" className="secondary-action" onClick={onClose}>Cancel</button>
        {(property||kind) && <button className="primary-action" type="submit">{returnTo ? 'Apply and return to '+returnTo : 'Preview effect'}</button>}
      </div>
    </form>
  </Dialog>;
}

function AnnualLedger({data,plan,projection,real,onYear,changed,selectedYear,onSelectYear}) {
  const [selected,select]=useState('all');
  const items=['properties','debts'].flatMap(list=>data[list].map((item,index)=>({key:list+index,list,item})));
  const choice=items.find(i=>i.key===selected);
  const source=choice?propertyDebtPlan(plan,{...empty,[choice.list]:[choice.item]}):plan;
  const display=getDisplayInputs(plan);
  const timeline=loanTimeline(data,display.projectionStartYear);
  const columns=[
    ['Rent','in'],['Cash from sale','in'],['Purchase cash','out'],['Ownership costs','out'],
    ['Scheduled payments','out'],['Interest accrued','out'],['Sale payoff','out'],['Sale deficit','out'],
    ['Property value'],['Mortgage left'],['Other loans left'],['Net value'],
  ];
  const rows=projection.yearlyData.map(row=>{
    const a=propertyDebtYear(source,row.year,row.schedule?.monthsAlive);
    if(choice?.list==='debts'){
      const detail=loanYearDetail(timeline[data.debts.indexOf(choice.item)],row.year-display.projectionStartYear,row.schedule?.monthsAlive);
      Object.assign(a,{payments:detail.payment,interest:detail.interest,debtBalance:detail.remaining,net:-detail.remaining});
    }
    const growth=real?1+display.inflation:1;
    const price=growth**(row.year-display.projectionStartYear);
    const flows=[a.rent,a.sale,a.purchaseCash,a.annualCosts,a.payments,a.interest,a.salePayoff,a.saleDeficit].map(n=>n/price);
    const balances=[a.propertyValue,a.mortgageBalance,a.debtBalance,a.net].map(n=>n/(price*growth));
    const [value,mortgage,loans,net]=balances;
    return {year:row.year,age:row.age,spouseAge:row.spouseAge,value,mortgage,loans,open:net,cells:[...flows,...balances]};
  });
  const included=choice?[choice]:items;
  const events=propertyMilestones(included.map(i=>i.list==='debts'?{...i,item:{...i.item,months:timeline[data.debts.indexOf(i.item)].months.length}}:i),rows[0].year,rows.at(-1).year);
  const hasHome=included.some(i=>i.list==='properties');
  const hasLoan=included.some(i=>i.list==='debts');
  const lines=[
    ...(hasHome?[['value','Property value'],['mortgage','Mortgage left']]:[]),
    ...(hasLoan?[['loans','Other loans left']]:[]),
    ['open','Net value'],
  ];
  return <>
    <label>Show schedule for<select value={choice?.key ?? 'all'} onChange={e=>select(e.target.value)}>
      <option value="all">All additional properties and debts</option>
      {items.map(({item,key,list})=><option key={key} value={key}>{item.name} ({list==='properties'?'property':'debt'})</option>)}
    </select></label>
    <p>{real?'Today’s dollars':'Future dollars'}. Loan payments include interest. Cash from sale already excludes charges and the mortgage payoff. Net value is extra property equity minus other installment debt.</p>
    <OptionChart title="Year-end property and loans" rows={rows} real={real} series={lines}
      initialYear={rows[0].year} selectedYear={selectedYear} onSelectYear={onSelectYear}
      onYear={changed?undefined:year=>onYear(year,'accounts')}
      details={row=><p>Scheduled payments this year: <b>{payment(row.cells[4])}</b></p>}/>
    {events.length>0 && <div className="pd-events">
      <b>Purchase, sale and payoff dates</b>
      <div>{events.map(([year,label])=><button key={year} type="button" aria-pressed={selectedYear===year} onClick={()=>onSelectYear(year)}>{yearLabel(year,rows)}: {label}</button>)}</div>
    </div>}
    <h4>All annual figures</h4>
    <div className="pd-table" role="region" aria-label="Annual property and debt schedule" tabIndex={0}>
      <table><thead><tr><th scope="col">Year</th>{columns.map(([title])=><th scope="col" key={title}>{title}</th>)}</tr></thead>
        <tbody>{rows.map(({year,cells})=><tr key={year} aria-current={year===selectedYear?'true':undefined}>
          <th scope="row">{changed?yearLabel(year,rows):<button className="text-action" type="button" onClick={()=>onYear(year,'accounts')}>{yearLabel(year,rows)}</button>}</th>
          {columns.map(([title,role],i)=><td key={title} data-money={moneyRole(cells[i],role)}>{money(cells[i])}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
  </>;
}
function editorFields(data,debtPage) {
  if (!debtPage) return {properties:data.properties};
  const loans={...data};
  delete loans.properties;
  return loans;
}

function Editor({inputs,results,real,onApply,onSave,cardBalance,onCost,onYear,existing,selectedYear,onSelectYear,debtPage,onGo,onPending}) {
  // Keep the loan schedule and its payoff settings together. Always read
  // the other section from the applied plan, even with a preview open.
  const [local,setLocal]=useState(()=>editorFields(existing,debtPage));
  const update=next=>setLocal(editorFields(next,debtPage));
  const draft=useMemo(()=>({...existing,...local}),[existing,local]);
  const [editing,edit]=useState(null);
  const preview=useRef(null);
  const changed=JSON.stringify(existing)!==JSON.stringify(draft);
  // A purchase from the timeline would otherwise remount this editor
  // with a different property list, losing any uncommitted changes.
  useLayoutEffect(()=>{
    onPending?.(changed);
    return ()=>onPending?.(false);
  },[changed,onPending]);
  const plan=useMemo(()=>changed?propertyDebtPlan(inputs,draft):inputs,[inputs,draft,changed]);
  const projection=useMemo(()=>changed?simulatePlan(plan):results,[plan,changed,results]);
  const display=useMemo(()=>getDisplayInputs(inputs),[inputs]);
  const start=display.projectionStartYear;
  const end=start+display.planThroughAge-display.currentAge;
  const valid=projection.summary.calculationValid && !!projection.yearlyData.length;
  const problem=changed && inputError(plan);
  const discount=real?1+display.inflation:1;
  const endValue=result=>result.summary.calculationValid?result.yearlyData.at(-1)?.total/discount**result.yearlyData.length:null;
  const gap=result=>{
    if (!result.summary.calculationValid) return '—';
    const year=computeShortfallInfo(result).firstShortfallYear;
    return year==null?'None':yearLabel(year,result);
  };
  const last=projection.yearlyData.at(-1);
  const held=last?.schedule?.additional?.net ?? 0;
  const timeline=useMemo(()=>loanTimeline(draft,start),[draft,start]);
  function group(list) {
    const property=list==='properties';
    return <div data-jump={list}>
      <div className="pd-head">
        <h4>{property?'Your properties':'Your loans'}</h4>
        <button className="secondary-action" type="button" disabled={draft[list].length>=50} onClick={()=>edit({list,index:draft[list].length})}>
          + Add {property?'property':'loan or card'}
        </button>
      </div>
      <p>{property?'Enter a second home, rental or future purchase here with its mortgage. The annual schedule also shows loans from '+spendingSections.debts+'.':'Add loans, cards, leases and support payments. Your home and other properties have their own mortgage fields.'}</p>
      {draft[list].map((row,index)=>{
        const first=row.startYear ?? start;
        const term=property?row.months:timeline[index].months.length;
        const lastPayment=first+Math.floor((term-1)/12);
        return <div key={index} className="pd-item">
          <div>
            <b>{row.name}</b>{row.kind && <>: {[row.kind,row.borrower].filter(Boolean).join(', ')}</>}
            <p>{row.startYear==null?'Already held':'Starts '+yearLabel(first,plan)}
              {property && <>. {money(row.value)} {row.startYear==null?'value':'purchase'}{row.saleYear!=null?', sale in '+yearInText(row.saleYear,plan):''}</>}
              {isCommitment(row.kind)?<>. {payment(row.payment||row.balance/row.months)} a month, ends in {yearInText(lastPayment,plan)}</>:
                row.balance>0 && <>. {money(row.balance)} financed, {payment(property?monthly(row):timeline[index].months[0]?.payment)} in month one at {asPercent(row.apr)}%, {row.saleYear!=null && row.saleYear<=lastPayment?'payoff at sale':'ends in '+yearInText(lastPayment,plan)}</>}</p>
            {(first>end || row.saleYear>end || (row.saleYear!=null && row.saleYear<start)) && <p className="notice" data-level="warning">
              {first>end?'The start year is after your plan ends.':'The sale year falls outside your plan.'} Choose Edit to review the date for {row.name}. We include only the years your plan covers.</p>}
          </div>
          <div className="pd-actions">
            <button className="text-action" type="button" aria-label={'Edit '+row.name} onClick={()=>edit({list,index})}>Edit</button>
            <button className="text-action" type="button" aria-label={'Remove '+row.name} onClick={()=>update({...draft,[list]:draft[list].filter((_,i)=>i!==index)})}>Remove</button>
          </div>
        </div>;
      })}
    </div>;
  }
  const outcome=(changed || draft.properties.length+draft.debts.length>0) && <div ref={preview} tabIndex={changed?-1:undefined} className={changed?'pd-preview':undefined}>
    <h4>{changed?'Preview changes':'Effect on your plan'}</h4>
    {valid ? <>
      <dl>
        <div><dt>First year you could fall short</dt><dd>{gap(projection)}</dd>{changed && <small>Current plan: {gap(results)}</small>}</div>
        <div><dt>Portfolio value in {yearLabel(last.year,last)}</dt><dd>{money(endValue(projection))}</dd>{changed && <small>Current plan: {money(endValue(results))}</small>}</div>
        <div><dt>Extra net value in {yearLabel(last.year,last)}</dt><dd>{money(held/discount**projection.yearlyData.length)}</dd><small>Outside the portfolio</small></div>
      </dl>
      <p>{real?'Today’s dollars':'Future dollars'}. Unsold property and loans are separate from your portfolio. This assumes you pay every bill.</p>
      {gap(projection)!=='None' && <p className="notice" data-level="warning">Your income and portfolio might fall short of expenses in {gap(projection)}. The equity estimate assumes you make every loan payment. It leaves out default, late fees and foreclosure.</p>}
    </> : <p role="alert" className="notice" data-level="problem">We couldn’t finish this projection. {problem || projection.summary.blockers?.[0]?.message || projection.summary.modelNotices?.[0]}{' '}
      <button type="button" className="text-action" onClick={()=>onGo({tab:'history'})}>Open Things to check</button></p>}
    {changed && <p role="status">This is a preview. To keep it, apply your changes or save a copy before you leave.</p>}
  </div>;
  return <div className="pd-panel">
    {group(debtPage?'debts':'properties')}
    {!debtPage && <>
      <SaleNotice sale={homeSaleFor(inputs,results,real)} onSelect={changed?undefined:onYear}/>
      {!changed && <div className="pd-actions">
        <button className="text-action" type="button" onClick={()=>onCost(COST_SECTIONS[0])}>Main home and mortgage</button>
        <button className="text-action" type="button" onClick={()=>onGo({tab:'debts'})}>Edit loans and credit cards</button>
      </div>}
    </>}
    {changed ? <>
      {outcome}
      <div className="pd-actions pd-apply">
        <button type="button" disabled={!!problem} className="primary-action" onClick={()=>onApply(plan)}>Apply changes</button>
        <button className="text-action" type="button" disabled={!!problem} onClick={()=>onSave(plan,debtPage?'Debt payoff alternative':'Property and debt alternative')}>Save as new plan</button>
        <button className="text-action" type="button" onClick={()=>update(existing)}>Discard preview</button>
      </div>
    </> : cardBalance}
    {debtPage && <>
      {draft.debts.some(isCard) && <p>You’re using individual cards. To use a combined balance, remove all individual cards and apply the changes first.</p>}
      <DebtSummary {...{projection,display,plan,changed,onCost,onGo,valid}}/>
    </>}
    {!changed && outcome}
    {debtPage && valid && draft.debts.some(d=>!isCommitment(d.kind)) && <PayoffOptions {...{draft,plan,display,onSave}} onPreview={next=>{
      update(next);
      requestAnimationFrame(()=>preview.current?.focus());
    }}/>}
    {debtPage && valid && <MonthlyPayments projection={projection}/>}
    {valid && !!(draft.properties.length+draft.debts.length) && <Fold data-jump="property-years" title="Annual schedule"
      value={projection.yearlyData.length+(projection.yearlyData.length===1?' year':' years')}>
      <AnnualLedger key={JSON.stringify(draft)} {...{data:draft,plan,projection,real,onYear,changed,selectedYear,onSelectYear}}/>
    </Fold>}
    <Fold data-jump="property-method" title="How purchases, loans and rent affect your portfolio" value="Sales, interest, rent and taxes">
      <p>When you buy, the plan takes the down payment from cash. A sale in January ends ownership costs and rent. We add what’s left after fees and the loan payoff to cash. If the sale doesn’t cover those costs, the difference becomes a bill.</p>
      <p>Loans use monthly interest and the payment terms you enter. Yearly ownership costs and after-tax rent follow plan inflation. The yearly model credits rent to cash upfront. The monthly view spreads it across the year. Include any taxes in rent and sale assumptions. Separate rental tax, depreciation, deductions and benefit effects are outside this estimate.</p>
      {debtPage && <p>The combined card balance reduces portfolio value. Individual cards follow their own loan schedules outside portfolio value.</p>}
    </Fold>
    {editing && <EntryDialog {...editing} data={draft} first={start} last={end} plan={plan}
      onClose={()=>edit(null)} onAccept={next=>{update(next);edit(null);}}/>}
  </div>;
}

export function PropertyDebt(props) {
  const existing=propertyHousehold(props.inputs).propertyDebt ?? empty;
  return <Editor key={JSON.stringify(editorFields(existing,props.debtPage))} {...props} existing={existing}/>;
}

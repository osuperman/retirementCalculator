import { useEffect, useMemo, useRef, useState } from 'react';
import { computeShortfallInfo, getDisplayInputs, simulatePlan } from '../finance/engine.js';
import { mortgageYear, propertyDebtError, propertyDebtPlan, propertyDebtYear, propertyHousehold } from '../finance/propertyDebt.js';
import { COST_SECTIONS } from './navigation.js';
import { homeSaleFor } from './homeSale.js';
import { SaleNotice } from './HomeSale.jsx';
import { OptionChart } from './OptionChart.jsx';
import { propertyMilestones } from './propertyMilestones.js';
import { ageLabel, yearLabel } from './yearLabels.js';
import './PropertyDebt.css';

const amount=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const money=n=>Number.isFinite(n)?amount.format(n):'—';
const initialLoan={name:'',startYear:null,balance:0,apr:0,months:0};
const initialHome={...initialLoan,value:'',growth:0,annualCosts:0,annualRent:0,saleYear:null,saleCostRate:0};
const empty={properties:[],debts:[]};
const rateFields=['apr','growth','saleCostRate'];
const monthly=item=>mortgageYear(item.balance,item.apr,item.months,0,1).payment;
const asPercent=value=>Number((value*100).toPrecision(12));

function EntryDialog({list,index,data,first,last,plan,onAccept,onClose}) {
  const property=list==='properties';
  const original=data[list][index];
  const [draft,setDraft]=useState(()=>{
    const item=original || (property?initialHome:{...initialLoan,balance:'',months:''});
    return Object.fromEntries(Object.entries(item).map(([key,value])=>[key,rateFields.includes(key)?asPercent(value):value]));
  });
  const [issue,setIssue]=useState('');
  const dialog=useRef(null);
  useEffect(()=>{
    const modal=dialog.current;
    modal.showModal();
    modal.querySelector('input').focus();
    return ()=>modal.close();
  },[]);
  const value=key=>{
    if (key==='name') return draft.name.trim();
    if (draft[key]==='' || draft[key]==null) return key.endsWith('Year')?null:NaN;
    return Number(draft[key])/(rateFields.includes(key)?100:1);
  };
  const row=Object.fromEntries(Object.keys(draft).map(key=>[key,value(key)]));
  const field=(key,label,extra={})=><label>{label}<input type="number" min={0} step="any"
    value={draft[key] ?? ''} onChange={e=>{setIssue('');setDraft({...draft,[key]:e.target.value});}} required {...extra}/>
    {key.endsWith('Year') && Number.isInteger(row[key]) && row[key]>=first && row[key]<=last &&
      <span aria-live="polite">{ageLabel(row[key],plan)}</span>}
  </label>;
  function accept(e) {
    e.preventDefault();
    const next={...data,[list]:[...data[list]]};
    next[list][index]=row;
    const error=propertyDebtError(next);
    if (error) setIssue(error);
    else onAccept(next);
  }
  const pastStart=original?.startYear!=null && original.startYear<first;
  return <dialog className="pd-dialog" ref={dialog} aria-labelledby="pd-title" onCancel={onClose}>
    <form onSubmit={accept}>
      <h3 id="pd-title">{original?'Edit':'Add'} {property?'property':'installment debt'}</h3>
      <p>Give it a nickname, like “Lake house” or “Car loan”. Your saved plans and exports will show this name.</p>
      <div className="pd-fields">
        <label>Name<input required type="text" maxLength={80} value={draft.name} onChange={e=>{setIssue('');setDraft({...draft,name:e.target.value});}}/></label>
        {field('startYear',property?'Purchase year':'Loan start year',{min:pastStart?original.startYear:first,max:Math.max(last,original?.startYear ?? 0),step:1,placeholder:'Already held',required:false})}
      </div>
      <p>Leave the start year blank for an existing {property?'property':'loan'}. Use its current amounts and months remaining. New purchases and loans start in January.</p>
      {property && <>
        <div className="pd-fields">
          {field('value',row.startYear==null?'Current property value ($)':'Purchase price in that year ($)',{min:.01})}
          {field('growth','Annual value change (%)',{min:-100,max:100})}
          {field('annualCosts','Annual ownership costs ($)')}
          {field('annualRent','Annual rent after taxes ($)')}
          {field('saleYear','Sale year',{min:Math.min(first,original?.saleYear ?? first),max:Math.max(last,original?.saleYear ?? 0),step:1,placeholder:'Keep property',required:false})}
          {field('saleCostRate','Sale fees and taxes (% of price)',{max:100})}
        </div>
        <p>Enter ownership costs and rent at today’s prices. Exclude the mortgage payment from costs. Enter rent after tax but before the costs above.</p>
        <h4>Mortgage</h4>
      </>}
      <div className="pd-fields">
        {field('balance',row.startYear==null?'Current loan balance ($)':'Amount financed ($)',{min:property?0:.01})}
        {field('apr','Fixed annual interest (%)',{max:100})}
        {field('months',row.startYear==null?'Months remaining':'Loan term in months',{step:1,min:row.balance>0?1:0,max:600})}
      </div>
      {!property && <p>We assume you spend the loan on the purchase right away. Only the payments come out of your portfolio. Leave those payments out of your other budgets so they’re counted once.</p>}
      <p>Monthly payment <strong>{row.balance>0 && !row.months?'—':money(monthly(row))}</strong>
        {property && row.startYear!=null && <> · Cash at purchase <strong>{money(row.value-row.balance)}</strong></>}</p>
      {issue && <p role="alert">{issue}</p>}
      <div className="pd-actions">
        <button className="primary-action" type="submit">Preview effect</button>
        <button type="button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  </dialog>;
}

function AnnualLedger({data,plan,projection,real,onYear,changed,selectedYear,onSelectYear}) {
  const [selected,select]=useState('all');
  const items=['properties','debts'].flatMap(list=>data[list].map((item,index)=>({key:list+index,list,item})));
  const choice=items.find(i=>i.key===selected);
  const source=choice?propertyDebtPlan(plan,{...empty,[choice.list]:[choice.item]}):plan;
  const display=getDisplayInputs(plan);
  const columns=['Year','Rent','Cash from sale','Purchase cash','Ownership costs','Loan payments','Interest in payments','Sale payoff','Sale deficit','Property value','Mortgage left','Other loans left','Net value'];
  const rows=projection.yearlyData.map(row=>{
    const a=propertyDebtYear(source,row.year,row.schedule?.monthsAlive);
    const growth=real?1+display.inflation:1;
    const price=growth**(row.year-display.projectionStartYear);
    const flows=[a.rent,a.sale,a.purchaseCash,a.annualCosts,a.payments,a.interest,a.salePayoff,a.saleDeficit].map(n=>n/price);
    const balances=[a.propertyValue,a.mortgageBalance,a.debtBalance,a.net].map(n=>n/(price*growth));
    const [value,mortgage,loans,net]=balances;
    return {year:row.year,age:row.age,spouseAge:row.spouseAge,value,mortgage,loans,open:net,cells:[...flows,...balances]};
  });
  const included=choice?[choice]:items;
  const events=propertyMilestones(included,rows[0].year,rows.at(-1).year);
  const hasHome=included.some(i=>i.list==='properties');
  const hasLoan=included.some(i=>i.list==='debts');
  const lines=[
    ...(hasHome?[['value','Property value'],['mortgage','Mortgage left']]:[]),
    ...(hasLoan?[['loans','Other loans left']]:[]),
    ['open','Net value'],
  ];
  return <section data-jump="property-years">
    <h3>Annual schedule</h3>
    <label>Show schedule for<select value={choice?.key ?? 'all'} onChange={e=>select(e.target.value)}>
      <option value="all">All additional properties and debts</option>
      {items.map(({item,key,list})=><option key={key} value={key}>{item.name} · {list==='properties'?'Property':'Debt'}</option>)}
    </select></label>
    <p>{real?'Today’s dollars':'Future dollars'}. Loan payments include interest. Cash from sale already excludes charges and the mortgage payoff. Net value is extra property equity minus other installment debt.</p>
    <OptionChart title="Year-end property and loans" rows={rows} real={real} series={lines}
      initialYear={rows[0].year} selectedYear={selectedYear} onSelectYear={onSelectYear}
      onYear={changed?undefined:year=>onYear(year,'accounts')}
      details={row=><p>Loan payments this year · <b>{money(row.cells[4])}</b></p>}/>
    {events.length>0 && <div className="pd-events">
      <b>Purchase, sale and payoff dates</b>
      <div>{events.map(([year,label])=><button key={year} type="button" aria-pressed={selectedYear===year} onClick={()=>onSelectYear(year)}>{yearLabel(year,rows)} · {label}</button>)}</div>
    </div>}
    <details>
    <summary>See all annual figures</summary>
    <div className="pd-table" role="region" aria-label="Annual property and debt schedule" tabIndex={0}>
      <table><thead><tr>{columns.map(title=><th scope="col" key={title}>{title}</th>)}</tr></thead>
        <tbody>{rows.map(({year,cells})=><tr key={year} aria-current={year===selectedYear?'true':undefined}>
          <th scope="row">{changed?yearLabel(year,rows):<button type="button" onClick={()=>onYear(year,'accounts')}>{yearLabel(year,rows)} →</button>}</th>
          {cells.map((n,i)=><td key={columns[i+1]}>{money(n)}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
    </details>
  </section>;
}

function Editor({inputs,results,real,onApply,onSave,onPage,onCost,onYear,existing,selectedYear,onSelectYear}) {
  const [draft,update]=useState(existing);
  const [editing,edit]=useState(null);
  const changed=JSON.stringify(existing)!==JSON.stringify(draft);
  const plan=useMemo(()=>changed?propertyDebtPlan(inputs,draft):inputs,[inputs,draft,changed]);
  const projection=useMemo(()=>changed?simulatePlan(plan):results,[plan,changed,results]);
  const display=getDisplayInputs(inputs);
  const start=display.projectionStartYear;
  const end=start+display.planThroughAge-display.currentAge;
  const valid=projection.summary.calculationValid && !!projection.yearlyData.length;
  const discount=real?1+display.inflation:1;
  const endValue=result=>result.summary.calculationValid?result.yearlyData.at(-1)?.total/discount**result.yearlyData.length:null;
  const gap=result=>{
    if (!result.summary.calculationValid) return '—';
    const year=computeShortfallInfo(result).firstShortfallYear;
    return year==null?'None':yearLabel(year,result);
  };
  const last=projection.yearlyData.at(-1);
  const held=last?.schedule?.additional?.net ?? 0;
  function group(list) {
    const property=list==='properties';
    return <section data-jump={list}>
      <h3>{property?'Additional properties':'Installment debts'}</h3>
      <p>{property?'Use this for a second home, rental or future purchase. Include its mortgage here only.':'Enter fixed-payment loans, such as a car or personal loan. Keep credit cards and mortgages in their own sections.'}</p>
      {draft[list].map((row,index)=>{
        const first=row.startYear ?? start;
        const lastPayment=first+Math.floor((row.months-1)/12);
        return <div key={index} className="pd-item">
          <div>
            <b>{row.name}</b>
            <p>{row.startYear==null?'Already held':'Starts '+yearLabel(first,plan)}
              {property && <> · {money(row.value)} {row.startYear==null?'value':'purchase'}{row.saleYear!=null?' · Sale in '+yearLabel(row.saleYear,plan):''}</>}
              {row.balance>0 && <> · {money(row.balance)} financed · {money(monthly(row))}/mo at {asPercent(row.apr)}% · {row.saleYear!=null && row.saleYear<=lastPayment?'Payoff at sale':'Last payment in '+yearLabel(lastPayment,plan)}</>}</p>
            {(first>end || row.saleYear>end || (row.saleYear!=null && row.saleYear<start)) && <p className="pd-warn">One of these dates falls outside the years in your plan. We’ve included only the years your plan covers.</p>}
          </div>
          <div className="pd-actions">
            <button type="button" aria-label={'Edit '+row.name} onClick={()=>edit({list,index})}>Edit</button>
            <button type="button" aria-label={'Remove '+row.name} onClick={()=>update({...draft,[list]:draft[list].filter((_,i)=>i!==index)})}>Remove</button>
          </div>
        </div>;
      })}
      <button className="pd-add" type="button" disabled={draft[list].length>=50} onClick={()=>edit({list,index:draft[list].length})}>
        + Add {property?'property':'installment debt'}
      </button>
    </section>;
  }
  return <div className="pd-panel">
    <div className="pd-intro">
      <h3>Plan for another property or loan</h3>
      <SaleNotice sale={homeSaleFor(inputs,results,real)} onSelect={changed?undefined:onYear}/>
      <p>Thinking about buying a second home or taking out a loan? Try it here before changing your plan. Keep your main home and credit card in their own sections. Leave out payments you already included in spending.</p>
      {!changed && <div className="pd-actions">
        <button type="button" onClick={()=>onCost(COST_SECTIONS[0])}>Main home and mortgage →</button>
        <button type="button" onClick={()=>onPage('savings')}>Credit card settings →</button>
      </div>}
    </div>
    {group('properties')}{group('debts')}
    {(changed || draft.properties.length+draft.debts.length>0) && <>
      <section>
        <h3>{changed?'Preview changes':'Effect on your plan'}</h3>
        {valid ? <>
          <dl>
            <div><dt>First year you could fall short</dt><dd>{gap(projection)}</dd>{changed && <small>Current plan · {gap(results)}</small>}</div>
          <div><dt>Portfolio value in {yearLabel(last.year,last)}</dt><dd>{money(endValue(projection))}</dd>{changed && <small>Open plan · {money(endValue(results))}</small>}</div>
          <div><dt>Extra net value in {yearLabel(last.year,last)}</dt><dd>{money(held/discount**projection.yearlyData.length)}</dd><small>Outside the portfolio</small></div>
          </dl>
          <p>{real?'Today’s dollars':'Future dollars'}. We keep unsold property and loans separate from your portfolio. The payment schedule assumes you pay every bill.</p>
          {gap(projection)!=='None' && <p className="pd-warn">Your income and portfolio might fall short of expenses in {gap(projection)}. The equity estimate assumes you make every loan payment. It leaves out default, late fees and foreclosure.</p>}
        </> : <p role="alert">Review your plan before relying on the projection. {projection.summary.modelNotices?.[0]}</p>}
        {changed && <>
          <p role="status">This is a preview. To keep it, apply your changes or save a copy before you leave.</p>
          <div className="pd-actions">
            <button type="button" className="primary-action" onClick={()=>onApply(plan)}>Apply changes</button>
            <button type="button" onClick={()=>onSave(plan,'Property and debt alternative')}>Save as new plan</button>
            <button type="button" onClick={()=>update(existing)}>Discard preview</button>
          </div>
        </>}
      </section>
      {valid && !!(draft.properties.length+draft.debts.length) && <AnnualLedger key={JSON.stringify(draft)} {...{data:draft,plan,projection,real,onYear,changed,selectedYear,onSelectYear}}/>}
    </>}
    <details>
      <summary>How purchases, loans and rent affect your portfolio</summary>
      <p>When you buy, the plan takes the down payment from cash. A sale in January ends ownership costs and rent. We add what’s left after fees and the loan payoff to cash. If the sale doesn’t cover those costs, the difference becomes a bill.</p>
      <p>Loans amortize monthly at a fixed rate with no additional fees. Yearly ownership costs and after-tax rent follow plan inflation. The yearly model credits rent to cash upfront. The monthly view spreads it across the year. Include any taxes in rent and sale assumptions. Separate rental tax, depreciation, deductions and benefit effects are outside this estimate.</p>
    </details>
    {editing && <EntryDialog {...editing} data={draft} first={start} last={end} plan={plan}
      onClose={()=>edit(null)} onAccept={next=>{update(next);edit(null);}}/>}
  </div>;
}

export function PropertyDebt(props) {
  const existing=propertyHousehold(props.inputs).propertyDebt ?? empty;
  return <Editor key={JSON.stringify(existing)} {...props} existing={existing}/>;
}

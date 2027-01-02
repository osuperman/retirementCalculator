import {useEffect,useId,useMemo,useState} from 'react';
import {computeShortfallInfo,simulatePlan} from '../finance/engine.js';
import {propertyDebtPlan,propertyHousehold} from '../finance/propertyDebt.js';
import {isCommitment,strategies} from '../finance/loanSchedule.js';
import {yearLabel} from './yearLabels.js';
import {spendingSections} from './navigation.js';
import {Dialog} from './Dialog.jsx';
import {Fold,SectionRow} from './SectionRow.jsx';
import {moneyRole} from './moneyRoles.js';

const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const money=value=>Number.isFinite(value)?dollars.format(value):'—';
const flow=(value,role)=><span data-money={moneyRole(value,role)}>{money(value)}</span>;
const sum=(rows,fn)=>rows.reduce((n,r)=>n+(fn(r)||0),0);
const payments=r=>r.schedule.payment+(r.debtPayment||0)+(r.schedule.additional?.payments||0)-(r.schedule.additional?.commitments||0);
const balance=r=>r.schedule.mortgageBalance+(r.debtBalance||0)+(r.schedule.additional?.mortgageBalance||0)+(r.schedule.additional?.debtBalance||0);
const retirementIndex=d=>Math.max(0,d.retirementAge-d.currentAge);

function figures(result,d){
  const rows=result.yearlyData;
  let last=d.mortgageBalance||0;
  const interest=sum(rows,r=>{
    const s=r.schedule;
    const home=s.payment?Math.max(0,s.payment+s.mortgageBalance-last):0;
    last=s.mortgageBalance;
    return home+(s.additional?.interest||0)+(r.debtInterest||0);
  });
  const retirement=rows[retirementIndex(d)];
  const gap=computeShortfallInfo(result).firstShortfallYear;
  const lastOwed=rows.findLast(r=>payments(r)>0 || balance(r)>0 || r.schedule.additional?.salePayoff);
  return {interest,retirement,gap:gap==null?'None':yearLabel(gap,result),
    end:balance(rows.at(-1))>0?'Beyond this plan':lastOwed?yearLabel(lastOwed.year,result):'None scheduled'};
}

export function DebtSummary({projection,display:d,plan,changed,onCost,onGo,valid}){
  const p=propertyHousehold(plan);
  const data=p.propertyDebt;
  const current=(d.creditCardDebt||0)+(d.mortgageBalance||0)+sum([...(data?.properties||[]),...(data?.debts||[])],l=>l.startYear==null&&!isCommitment(l.kind)?l.balance:0);
  const {interest,retirement:r,end}=valid?figures(projection,d):{};
  const income=r?sum(['grossSalary','partTimeGross','ss','pension'],k=>r[k])+(r.schedule.additional?.rent||0):0;
  return <div data-jump="summary">
    <div className="pd-figures">
      <div>
        <h4>Debt summary{changed?' (preview)':''}</h4>
        <dl>
          <div><dt>Current balances</dt><dd>{money(current)}</dd></div>
          <div><dt>Interest through the plan</dt><dd>{flow(interest,'out')}</dd></div>
          <div><dt>Last year with debt</dt><dd>{end||'—'}</dd></div>
        </dl>
      </div>
      {r && <div>
        <h4>{d.mode==='couple'?'First retirement':'Retirement'}, {yearLabel(r.year,projection)}</h4>
        <dl>
          <div><dt>Year-end debt</dt><dd>{money(balance(r))}</dd></div>
          <div><dt>Average monthly payments</dt><dd>{flow(payments(r)/12,'out')}</dd></div>
          <div><dt>Share of income</dt><dd>{income?(100*payments(r)/income).toFixed(1)+'%':'No income entered'}</dd></div>
        </dl>
      </div>}
    </div>
    <p>Future dollars, assuming all payments are made. Includes mortgages and combined cards.{r && ' Income includes wages, part-time work, Social Security, pensions and net rent. It excludes withdrawals. We use the first plan year if you’ve already retired.'}</p>
    {!changed && <div className="pd-actions">
      <button className="text-action" onClick={()=>onCost(spendingSections.budget)}>Edit main mortgage</button>
      <button className="text-action" onClick={()=>onGo({tab:'property'})}>Edit other properties</button>
    </div>}
  </div>;
}

export function MonthlyPayments({projection}){
  const rows=projection.yearlyData;
  const first=payments(rows[0])/12;
  return <Fold title="When monthly payments change" value={money(first)+' a month in '+rows[0].year} amount={first}>
    <p>Payments include lump sums except mortgage payoffs from sales. A drop in payments leaves more for other expenses if your income and other bills stay the same.</p>
    <div className="pd-table" role="region" aria-label="Monthly payment changes" tabIndex={0}><table>
      <thead><tr><th>Year</th><th>Monthly average</th><th>Freed up vs. prior year</th><th>Year-end debt</th></tr></thead>
      <tbody>{rows.map((row,i)=><tr key={row.year}><th scope="row">{yearLabel(row.year,projection)}</th><td>{flow(payments(row)/12,'out')}</td><td>{i?money((payments(rows[i-1])-payments(row))/12):'—'}</td><td>{money(balance(row))}</td></tr>)}</tbody>
    </table></div>
  </Fold>;
}

function MarketTest({options}){
  const [running,start]=useState(false);
  const [state,set]=useState({});
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    if(!running) return;
    let worker;
    try{
      worker=new Worker(new URL('../finance/pairedMarkets.worker.js',import.meta.url),{type:'module'});
      worker.onmessage=({data})=>{set(data);if(data.scores||data.error) worker.terminate();};
      worker.onerror=()=>{set({error:true});worker.terminate();};
      worker.postMessage({inputs:options.map(o=>o.plan),source:0});
    }catch{set({error:true});}
    return ()=>worker?.terminate();
  },[running,options,attempt]);
  if(!running) return <button className="secondary-action pd-add" onClick={()=>start(true)}>Test options in 500 matching markets</button>;
  if(state.error) return <p role="alert" className="notice" data-level="problem">We couldn’t finish the market tests. Your loan entries are unchanged.{' '}
    <button type="button" className="text-action" onClick={()=>{set({});retry(attempt+1);}}>Retry market tests</button></p>;
  if(!state.scores) return <p role="status">Testing markets: {state.done||0} of 500</p>;
  return <div role="status"><h4>Tests that covered expenses without spending cuts</h4>
    {state.scores.map(({funded,count,unresolved},i)=><p key={i}>{options[i].label}: {funded} of {count-unresolved} completed, {unresolved} unfinished</p>)}</div>;
}

export function PayoffOptions({draft,onPreview,plan,display,onSave}){
  const id=useId();
  const [open,setOpen]=useState(false);
  const [amount,set]=useState('');
  const people=plan.mode==='couple'?[plan.couple.primary,plan.couple.spouse]:[plan];
  const untilRetirement=Math.min(...people.map(p=>(p.retirementAge-p.currentAge)*12+(p.retirementMonth||1)-1));
  const months=Math.max(1,untilRetirement);
  const options=useMemo(()=>{
    const base={...draft,budget:0,settleMonth:null};
    function option(label,data,cashStrategy){
      const input=propertyDebtPlan(plan,data);
      if(cashStrategy) propertyHousehold(input).cashStrategy=cashStrategy;
      const result=simulatePlan(input);
      return {label,data,plan:input,rows:result.yearlyData,stats:result.summary.calculationValid && result.yearlyData.length?figures(result,display):null,
        issue:result.summary.blockers?.[0]?.message || result.summary.modelNotices?.[0]};
    }
    return [option('As entered',draft),option('Scheduled payments',base),
      ...strategies.filter(()=>amount>0).map(order=>option(order,{...base,budget:Number(amount),order})),
      option(untilRetirement>0?'Before retirement':'Pay now, current order',{...base,settleMonth:months}),
      option('Pay now, use cash first',{...base,settleMonth:1},'cashFirst'),
      option('Pay now, use cash last',{...base,settleMonth:1},'cashLast')];
  },[draft,plan,amount,months,display,untilRetirement]);
  const leave=go=>{setOpen(false);go();};
  return <div className="fold">
    <SectionRow as="button" type="button" aria-haspopup="dialog" aria-controls={id} title="Compare payoff options" onClick={()=>setOpen(true)}
      value={draft.budget>0?money(draft.budget)+' a month extra':draft.settleMonth>0?'Pay off in month '+draft.settleMonth:'Scheduled payments'}
      amount={draft.budget} role="out" detail={draft.budget>0?draft.order:options.length+' options'}/>
    <Dialog id={id} open={open} className="pd-dialog pd-payoff" title="Compare payoff options" onClose={()=>setOpen(false)}>
    {draft.budget>0 && <p>Shared extra payments: {flow(draft.budget,'out')} a month, {draft.order}</p>}
    {draft.settleMonth>0 && <p>Pay off active loans in month {draft.settleMonth} of the plan.</p>}
    <p>Try one extra monthly amount across your loans. Scheduled payments keep each loan’s own extra payments. Shared extra payments skip paused loans, leases and support. Mortgages in property settings and combined cards keep their schedules.</p>
    <label data-jump="payoff">Extra each month ($)<input type="number" min="0" max="1000000000" value={amount} onChange={e=>set(e.target.value===''?'':Math.min(1e9,Math.max(0,Number(e.target.value))))}/></label>
    <p>{untilRetirement>0 && <>Before retirement pays the remaining balances in month {months} of your plan. </>}Pay now uses month one. Only active loans are settled. Leases and support stay on schedule. “Use cash first” and “Use cash last” change the withdrawal order for the entire plan. “Use cash first” sets no cash aside.</p>
    <div className="pd-table" tabIndex={0} role="region" aria-label="Payoff comparisons"><table>
      <thead><tr>{['Option','Interest','Total tax','First year payments','Cash used in first year','Retirement account withdrawals in first year','Last year with debt','First shortfall','Ending portfolio value','Keep option'].map(h=><th key={h}>{h}</th>)}</tr></thead>
      <tbody>{options.map(({label,rows,stats,plan:input,data,issue},i)=><tr key={label}><th scope="row">{label}</th>
        {stats?<><td>{flow(stats.interest,'out')}</td><td>{flow(sum(rows,r=>r.fullYearTax??r.tax),'out')}</td>
          <td>{flow(payments(rows[0]),'out')}</td><td>{flow(rows[0].fromCash,'transfer')}</td><td>{flow(sum(['from401k','fromIra','fromRoth','fromInherited'],key=>rows[0][key]),'transfer')}</td>
          <td>{stats.end}</td><td>{stats.gap}</td><td>{money(rows.at(-1).total)}</td>
          <td>{i>0 && (i<options.length-2?<button className="text-action" onClick={()=>leave(()=>onPreview(data))} aria-label={'Preview '+label}>Preview</button>:<button className="text-action" onClick={()=>leave(()=>onSave(input,label))} aria-label={'Save a copy: '+label}>Save a copy</button>)}</td></>:<td colSpan={9}>
            We couldn’t compare this option. {issue || 'Review the balances and payment dates in Your loans.'}
          </td>}</tr>)}</tbody>
    </table></div>
    <p>Future dollars across your plan. Withdrawals cover all expenses. A shortfall means some payments may be unaffordable. Ending portfolio value excludes separate loans.</p>
    <MarketTest key={JSON.stringify([plan,amount])} options={options}/>
    </Dialog>
  </div>;
}

import { Fragment, useId } from 'react';
import { ChevronRight } from 'lucide-react';
import { fmtMoneyFull } from '../finance/engine.js';
import { monthlyBudget } from '../finance/schedule.js';
import { monthNames } from './healthcareDates.js';
import { moneyRole } from './moneyRoles.js';
import { monthDetail } from './monthlyCalendar.js';
import { COST_SECTIONS } from './navigation.js';
import { scrollToWorkspaceElement, workspaceScrollOffset } from './revealSection.js';
import { yearLabel } from './yearLabels.js';
import './MonthlyCalendar.css';

const cents=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const exact=n=>cents.format(Math.abs(n)<.005 ? 0 : n);
const columns=[['income','Income','in'],['expenses','Bills','out'],['tax','Set aside for tax','out'],
  ['need','Withdrawal needed'],['running','Total so far']];
const reviewDates={tab:'settings',page:'income',label:'Edit income dates'};
const reviewTaxes={tab:'taxReport',label:'Open Projected taxes'};
const withholding={tab:'budget',section:COST_SECTIONS[2],field:'withholding',label:'Edit withholding'};

function Amount({value,role}) {
  return <span data-money={moneyRole(value*100,role)}>{exact(value)}</span>;
}

function Source({source,onOpen}) {
  return <button type="button" className="text-action" onClick={()=>onOpen(source)}>{source.label}</button>;
}

function Items({items,role,onOpen}) {
  return <dl>{items.map(({label,amount,source},i)=><div className="mc-item" key={i}>
    <dt>{label}</dt>
    <dd><Amount value={amount} role={role}/></dd>
    {source && <dd><Source source={source} onOpen={onOpen}/></dd>}
  </div>)}</dl>;
}

function MonthDetail({row,rows,inputs,months,entry,onMonthlySource,monthlyFeedback}) {
  const {month,income,expenses,tax,need,running,sources}=entry;
  const data=monthDetail(row,rows,inputs,months,entry);
  const name=monthNames[month-1];
  const label=name+' '+row.year;
  const open=source=>onMonthlySource(source,{year:row.year,month,label,need,expenses,income,tax,running});
  const previous=months[month-2]?.running ?? 0;
  const outcome=need>=.005 ? exact(need)+' needed from accounts' :
    need<=-.005 ? exact(-need)+' in income left over' : 'No withdrawal needed';
  return <div className="mc-detail">
    <div role="status">{monthlyFeedback}</div>
    <section tabIndex={-1} data-month-topic="withdrawal">
      <h4>{name} {yearLabel(row.year,row)} · {outcome}</h4>
      <p className="mc-equation"><Amount value={expenses} role="out"/> in bills + <Amount value={tax} role="out"/> set aside for tax − <Amount value={income} role="in"/> in income = <strong>{exact(need)}</strong></p>
      <p>Withdrawal needed shows what income doesn’t cover. Actual account withdrawals can differ.</p>
    </section>
    <section tabIndex={-1} data-month-topic="bills">
      <h5>Bills · <Amount value={expenses} role="out"/></h5>
      {data.bills.length>0 ? <Items items={data.bills} role="out" onOpen={open}/> : <p>No bills are projected for this month.</p>}
      {data.notes.map(({text,source},i)=><p key={i}>{text} {source && <Source source={source} onOpen={open}/>}</p>)}
      <p>We spread recurring costs across the year. Editing one can change several years.</p>
    </section>
    <div className="mc-pair">
    <section tabIndex={-1} data-month-topic="tax">
      <h5>Set aside for tax · <Amount value={tax} role="out"/></h5>
      <p>Withholding <Amount value={sources.withheld} role="out"/> · Quarterly amount <Amount value={sources.quarterly} role="out"/></p>
      <p>We split withholding across 12 months, up to the <Amount value={row.tax} role="out"/> yearly estimate.
        {row.phase==='accumulation' && ' We’ve already deducted tax on salary.'}
        {' '}We divide the rest between January, April, June and September.</p>
      <div className="mc-links"><Source source={reviewTaxes} onOpen={open}/><Source source={withholding} onOpen={open}/></div>
    </section>
    <section tabIndex={-1} data-month-topic="income">
      <div className="mc-links">
        <h5>Income · <Amount value={income} role="in"/></h5>
        <Source source={reviewDates} onOpen={open}/>
      </div>
      <Items items={data.income} role="in" onOpen={open}/>
      {data.incomeNotes.map((text,i)=><p key={i}>{text}</p>)}
    </section>
    </div>
    <section tabIndex={-1} data-month-topic="running">
      <h5>Total so far · {exact(running)}</h5>
      <p>We add withdrawal needs and subtract leftover income since January.</p>
      {month>1 && <p className="mc-equation">{exact(previous)} through {monthNames[month-2]} {need<0?'−':'+'} {exact(Math.abs(need))} for {name} = <strong>{exact(running)}</strong></p>}
      <p>We add unrounded monthly amounts. The table rounds to whole dollars and this breakdown to cents, so your sum may differ slightly.</p>
    </section>
  </div>;
}

export function MonthlyCalendar({inputs,plan,row,rows,sale,selectedMonth,onSelectMonth,onMonthlySource,monthlyFeedback}) {
  const prefix=useId();
  const months=monthlyBudget(row,plan,inputs,true);
  function select(button,month) {
    onSelectMonth(month);
    if (!month) return;
    // Closing a tall month above this row can move the new opener behind the
    // sticky header. Keep it in place whenever its details already fit.
    requestAnimationFrame(()=>{
      if (button.getAttribute('aria-expanded')!=='true' || !button.getClientRects().length) return;
      const top=button.getBoundingClientRect().top;
      const detail=document.getElementById(button.getAttribute('aria-controls'));
      if (top<workspaceScrollOffset() || detail?.getBoundingClientRect().top>window.innerHeight-140)
        scrollToWorkspaceElement(button);
    });
  }
  return <div className="mc-calendar">
    <table role="table" aria-label={'Monthly budget for '+yearLabel(row.year,row)+' in future dollars'}>
      <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Month</th>
        {columns.map(([key,label])=><th role="columnheader" scope="col" key={key}>{label}</th>)}
      </tr></thead>
      <tbody role="rowgroup">{months.map(entry=>{
        const month=entry.month;
        const name=monthNames[month-1];
        const open=selectedMonth===month;
        const detailId=prefix+'-details-'+month;
        return <Fragment key={month}>
          <tr role="row" className={'mc-row'+(open?' mc-selected':'')}>
            <th role="rowheader" scope="row">
              <button type="button" data-budget-month={month} aria-label={name+' details'}
                data-trail-location={open?'Monthly budget, '+name+' '+row.year:undefined}
                aria-expanded={open} aria-controls={open?detailId:undefined}
                onClick={event=>select(event.currentTarget,open?null:month)}>
                <ChevronRight size={18} aria-hidden="true"/>{name}
              </button>
              {sale?.year===row.year && month===1 && <strong className="sale-amount">Home sale · <span data-money={moneyRole(sale.amount,'in')}>{fmtMoneyFull(sale.amount)}</span> added to cash</strong>}
            </th>
            {columns.map(([key,label,role])=><td role="cell" key={key}>
              <span aria-hidden="true" className="mc-column">{label}</span>
              <span data-money={moneyRole(entry[key],role)}>{fmtMoneyFull(entry[key])}</span>
            </td>)}
          </tr>
          {open && <tr role="row" id={detailId} data-month-detail={month}>
            <td role="cell" colSpan={6}>
              <MonthDetail {...{row,rows,inputs,months,entry,onMonthlySource,monthlyFeedback}}/>
            </td>
          </tr>}
        </Fragment>;
      })}</tbody>
    </table>
  </div>;
}

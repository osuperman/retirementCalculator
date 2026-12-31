import {useEffect, useId, useMemo, useRef} from 'react';
import {fmtMoneyFull as money} from '../finance/engine.js';
import {moneyRole} from './moneyRoles.js';
import {incomeWithoutTransfer, rothYearReasons} from './rothYearReasons.js';
import {yearLabel, yearInText} from './yearLabels.js';
import './RothYearSchedule.css';

function Amount({value}) {
  return <strong data-money={moneyRole(value,'transfer')}>{money(value)}</strong>;
}

function difference(label, amount, plural = false) {
  if (!Math.round(Math.abs(amount))) return label + (plural ? ' stay' : ' stays') + ' the same.';
  return label + (amount > 0 ? ' rise' : ' fall') + (plural ? '' : 's') + ' by ' + money(Math.abs(amount)) + '.';
}

function YearExplanation({item, choice, strategy, onAssumptions}) {
  const before = useMemo(()=>incomeWithoutTransfer(choice.plan,item),[choice.plan,item]);
  const tax = item.tax - item.current.tax;
  const medical = item.medical - item.current.medical;
  const combined = tax + medical;
  const assistance = item.subsidy - item.current.subsidy;
  const surcharge = item.surcharge - item.current.surcharge;
  const ordinary = item.ordinary;
  const singleSource = item.transfers.find(t=>t.key==='individual' && t.amount > 0)?.source;
  return <div className="rys-detail">
    <div aria-live="polite" aria-atomic="true">
      <h4>Why {money(item.conversion)} in {yearInText(item.year,item)}?</h4>
      <p>{!item.conversion && <strong>{item.reason} </strong>}{strategy.explanation}</p>
      {item.top && <dl>
        <div><dt>Projected top of the {strategy.bracket}% bracket</dt><dd>{money(item.top)}</dd></div>
        {before != null && <div>
          <dt>{before < 0 ? 'Unused deduction without this transfer' : 'Ordinary taxable income without this transfer'}</dt>
          <dd>{money(Math.abs(before))}</dd>
        </div>}
        {before != null && <div><dt>Room before reaching the bracket limit</dt><dd>{money(Math.max(0,item.top-before))}</dd></div>}
        <div><dt>Ordinary taxable income with this schedule</dt><dd>{money(Math.max(0, ordinary))}</dd></div>
      </dl>}
      <dl>
        {item.capped && <div><dt>Requested transfer</dt><dd><Amount value={item.target}/></dd></div>}
        <div className="rys-total"><dt>{singleSource || 'Projected transfer'} to Roth IRA</dt><dd><Amount value={item.conversion}/></dd></div>
        {item.transfers.filter(t=>t.name && (t.amount || t.target)).map(t=><div key={t.key}>
          <dt>{t.name} · {t.amount ? t.source : 'No transfer'}{t.capped && ' (target ' + money(t.target) + ')'}</dt>
          <dd><Amount value={t.amount}/></dd>
        </div>)}
      </dl>
      {item.capped && <p>The target exceeds the amount available after setting aside any required withdrawals.</p>}
      {item.today>0 && Math.abs(item.target-item.today)>=1 && <p className="rys-note">
        The target of {money(item.today)} in today’s dollars becomes {money(item.target)} in {item.year} after inflation.
      </p>}
      {item.top && before!=null && item.conversion>0 && Math.abs(ordinary-before-item.conversion)>=1 &&
        <p className="rys-note">Other income or deductions also shift. {difference('Ordinary taxable income',Math.max(0,ordinary)-Math.max(0,before))}</p>}
      {item.top && item.conversion > 0 && <p className="rys-note">The planner tests $100 steps per person in today’s dollars. Taxes, withdrawals and taxable benefits can affect how much fits.</p>}
      {(choice.name !== 'Open plan' || choice.conversion>0) && <>
        <h4>Compared with {choice.name==='Open plan' ? 'no conversions' : 'your current plan'}</h4>
        <p>{difference('Income tax and penalties',tax,true)}<br/>{difference('Healthcare costs',medical,true)}</p>
        <div className="rys-total">
          <strong>{Math.round(Math.abs(combined)) ? combined > 0 ? 'Total extra cost' : 'Total cost reduction' : 'No difference in combined costs'}</strong>
          <strong>{money(Math.abs(combined))}</strong>
        </div>
        {Math.round(Math.abs(assistance)) > 0 && <p>{difference('Marketplace premium assistance',assistance)} Healthcare costs already reflect this amount.</p>}
        {item.coverageNotice && <p className="rys-note">{item.coverageNotice}</p>}
        {Math.round(Math.abs(surcharge)) > 0 && <p>{difference('Medicare surcharges',surcharge,true)} Healthcare costs already reflect this amount.</p>}
        {Math.round(Math.abs(item.laterSurcharge)) > 0 && <p>Looking ahead to {yearInText(item.year+2,item)}, {difference('Medicare surcharges',item.laterSurcharge,true)} That difference is included in that later year’s healthcare costs.</p>}
      </>}
    </div>
    <button type="button" className="text-action" onClick={onAssumptions}>Review tax and cash reserve assumptions</button>
  </div>;
}

export function RothYearSchedule({current,choice,real,year,onYear,onAssumptions}) {
  const {years,first,last,strategy} = useMemo(()=>rothYearReasons(current,choice,real),[current,choice,real]);
  const selected = years.find(row=>row.year===year) ?? years.find(row=>row.conversion) ?? years.find(row=>row.year===first);
  const list = useRef(null);
  const group = useId();
  useEffect(()=>{
    // Keep the active radio in view without scrolling the whole page.
    const region = list.current;
    const row = region?.querySelector('input:checked')?.closest('label');
    if (!row) return;
    if (row.offsetTop < region.scrollTop) region.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > region.scrollTop + region.clientHeight) {
      region.scrollTop = row.offsetTop + row.offsetHeight - region.clientHeight;
    }
  },[selected]);
  if (!selected) return <p>The plan has no retirement years available for this schedule.</p>;
  const visible = years.filter(row=>row.year === selected.year || (row.year >= first && row.year <= last));
  return <section className="roth-year-schedule" aria-label="Projected Roth transfers by year">
    <div className="rys-layout">
      <div className="rys-schedule">
        <h3>How much would move each year?</h3>
        <p>Choose a year to see how the planner calculated the transfer. {real ? 'Today’s' : 'Future'} dollars.</p>
        {(years.length>7 || first !== years[0].year || last !== years.at(-1).year) && <label className="rys-picker">Review year
          <select value={selected.year} onChange={event=>onYear(Number(event.target.value))}>
            {years.map(row=><option key={row.year} value={row.year}>{yearLabel(row.year,row)}</option>)}
          </select>
        </label>}
        <div className="rys-columns rys-head" aria-hidden="true">
          <span>Year and age</span><span>To Roth IRA</span><span>Why this amount?</span>
        </div>
        <div ref={list} className="rys-list" role="radiogroup" aria-label="Year, amount to Roth IRA and reason">
          {visible.map(row=><label key={row.year} className="rys-columns">
            <span><input type="radio" name={group} checked={selected.year===row.year}
              onChange={()=>onYear(row.year)}/>{yearLabel(row.year,row)}</span>
            <Amount value={row.conversion}/>
            <span>{row.reason}</span>
          </label>)}
        </div>
        <div className="rys-total"><strong>Total moved to Roth IRA</strong><Amount value={choice.conversion}/></div>
        {strategy.timing && <p>{strategy.timing}</p>}
      </div>
      <YearExplanation item={selected} choice={choice} strategy={strategy} onAssumptions={onAssumptions}/>
    </div>
  </section>;
}

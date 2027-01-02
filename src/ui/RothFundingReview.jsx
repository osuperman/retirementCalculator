import { useMemo, useRef } from 'react';
import { fmtMoneyFull as money, getDisplayInputs } from '../finance/engine.js';
import { reserveOutlook, reserveStatus, reviewFunding } from './rothFunding.js';
import { inheritedFundingName } from './rothFundingLabels.js';
import { yearLabel, yearInText } from './yearLabels.js';
import { moneyRole } from './moneyRoles.js';
import { Fold } from './SectionRow.jsx';
import './RothFundingReview.css';

const changed = amount => Math.abs(amount) >= 0.5;
const balance = (amount, role) => <span data-money={moneyRole(amount, role)}>{money(amount)}</span>;
const direction = amount => changed(amount) ? (amount > 0 ? 'rises by ' : 'falls by ') + money(Math.abs(amount)) : 'stays the same';
const percent = new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:2});

function ExtraCosts({row}) {
  const {tax,medical,next,before}=row;
  return <>
    {changed(tax) && <>{balance(tax,'out')} in extra income tax{changed(next.penalty-before.penalty) && ' and penalties'}</>}
    {changed(tax) && changed(medical) && ' and '}
    {changed(medical) && <>{balance(medical,'out')} in extra healthcare costs</>}
    {!changed(tax) && !changed(medical) && 'the added costs'}
  </>;
}

function WithdrawalChanges({items}) {
  return items.map(({key,label,delta},i)=>{
    const amount=<strong>{money(Math.abs(delta))} {delta>0?'more':'less'}</strong>;
    return <span key={key}>
      {i>0 && (i===items.length-1 ? ' and ' : ', ')}
      {key==='taxable' ? <>sell {amount} in brokerage investments</>
        : <>withdraw {amount} from {key==='cash' ? 'your cash and savings accounts' : <strong>{label}</strong>}</>}
    </span>;
  });
}

function FundingExplanation({row}) {
  if (row.soleSource==='cash') return <>You’d use <strong>your cash and savings accounts</strong> to cover <ExtraCosts row={row}/>.</>;
  if (row.soleSource==='surplus') return <>
    You’d use <strong>{money(Math.abs(row.surplus))}</strong> of the surplus you would otherwise deposit into {row.next.surplusDestination==='cash'?'cash':'your brokerage account'} to cover <ExtraCosts row={row}/>.
  </>;
  const increased=row.movements.filter(a=>a.delta>0);
  const decreased=row.movements.filter(a=>a.delta<0);
  const roundedNet=row.movements.reduce((total,a)=>total+Math.sign(a.delta)*Math.round(Math.abs(a.delta)),0);
  return <>You’d <WithdrawalChanges items={increased}/>
    {decreased.length ? <> and <WithdrawalChanges items={decreased}/>. The difference covers <ExtraCosts row={row}/>.</>
      : <> to cover <ExtraCosts row={row}/>.</>}
    {roundedNet!==Math.round(row.tax)+Math.round(row.medical) && ' Amounts are rounded separately.'}
  </>;
}

function FundingSources({row}) {
  const {movements, surplus, income, spending, next} = row;
  const destination = next.surplusDestination === 'cash' ? 'cash' : 'the brokerage account';
  return <ul className="rf-sources">
    {movements.map(({key, label, delta}) => <li key={key}>
      <strong>{label}</strong>: {key === 'taxable' ? 'Sales' : 'Withdrawals'} {delta > 0 ? 'rise by ' : 'fall by '}{money(Math.abs(delta))}
    </li>)}
    {!movements.length && <li>No difference in account withdrawals.</li>}
    {changed(surplus) && <li>The amount left to deposit into {destination} after paying expenses {direction(surplus)}.</li>}
    {changed(income) && <li>Income available for expenses {direction(income)}.</li>}
    {changed(spending) && <li>Other spending {direction(spending)}.</li>}
  </ul>;
}

function FundingAnswer({row,compared}) {
  const {next, tax, medical, reliable} = row;
  return <div aria-live="polite" aria-atomic="true">
    <h4>{tax >= 0.5 ? 'Where would the extra tax money come from?' : 'How would this schedule affect your costs?'}</h4>
    {!reliable && <p className="notice" data-level="warning">We couldn’t verify how all the costs were funded. Review the estimates for {yearInText(row.year, next)} before using this schedule.</p>}
    {next.missingBudget && <p className="notice" data-level="warning">Your plan has no estimate for everyday retirement expenses. Add your spending before relying on these figures.</p>}
    {changed(next.shortfall) && <p className="notice" data-level="problem">After all permitted withdrawals, you’d still need {balance(next.shortfall,'gap')} for expenses in {yearInText(row.year,next)}. {next.conversion ? 'Try a smaller conversion or review your spending.' : 'Review your spending.'}</p>}
    {row.fromAccounts || row.soleSource==='surplus' ? <p><FundingExplanation row={row}/></p> : <>
      <p>Compared with {compared}, income tax including penalties {direction(tax)}. The cost of healthcare {direction(medical)}.</p>
      <strong>Projected withdrawals compared with {compared}</strong>
      <FundingSources row={row}/>
    </>}
  </div>;
}

function Ledger({title, rows,baseline}) {
  return <table className="rf-ledger">
    <thead><tr><th scope="col">{title}</th><th scope="col">{baseline}</th><th scope="col">This schedule</th></tr></thead>
    <tbody>{rows.map(([label, before, next, role]) => <tr key={label}>
      <th scope="row">{label}</th>
      <td><span aria-hidden="true">{baseline}</span>{balance(before,role)}</td>
      <td><span aria-hidden="true">This schedule</span>{balance(next,role)}</td>
    </tr>)}</tbody>
  </table>;
}

function FundingDetails({row,baseline}) {
  const {before, next, accounts} = row;
  const Order = next.proportional ? 'ul' : 'ol';
  const remaining = [...next.rothOrder];
  if (next.reserveAllowed && next.reserve > 0) remaining.push('your cash reserve');
  remaining.push('available employer Roth accounts', 'health savings accounts for other costs from age 65');
  return <Fold title="Withdrawal order and annual totals" value={next.strategy} detail={yearLabel(row.year, next)}>
    <p>{next.strategy}. Your plan counts income, required withdrawals, scheduled payments and eligible health savings account withdrawals first. {next.proportional ? 'These accounts then cover a share based on their available balances.' : 'It then checks these accounts in order.'}</p>
    <Order className="funding-order">
      {next.order.map((name,i) => <li key={i}>{!next.proportional && (i+1)+'. '}{name}</li>)}
    </Order>
    <p>If costs remain, your plan checks {new Intl.ListFormat('en-US').format(remaining)}.</p>
    <Ledger baseline={baseline} title={yearLabel(row.year, next)} rows={[
      ['Income tax and penalties',before.tax,next.tax,'out'],
      ['Healthcare costs',before.medical,next.medical,'out'],
      ['Other spending',before.otherSpending,next.otherSpending,'out'],
      ['Total costs',before.tax+before.medical+before.otherSpending,next.tax+next.medical+next.otherSpending,'out'],
    ]}/>
    <Ledger baseline={baseline} title="Funding" rows={[
      ['Income for expenses',before.income,next.income,'in'],
      ...accounts.filter(a=>changed(a.before) || changed(a.next)).map(a=>[a.label,a.before,a.next,'transfer']),
      ['Total income and withdrawals',before.income+before.withdrawn,next.income+next.withdrawn],
    ]}/>
    <p>Taxes and other bills share the year’s funding. The comparison shows how each withdrawal differs. It doesn’t assign an individual tax payment to an account. Amounts are rounded separately.</p>
  </Fold>;
}

function CashReview({row,baseline}) {
  const {before, next, soleSource} = row;
  const difference = next.cashTaken - before.cashTaken;
  const status = reserveStatus(next);
  const low = status==='below';
  return <div className="rf-cash">
    <div>
      <h4>Cash and savings accounts</h4>
      <Ledger baseline={baseline} title={yearLabel(row.year,next)} rows={[
        ['Cash before withdrawals',before.cashBefore,next.cashBefore],
        ['Cash withdrawn for the year',before.cashTaken,next.cashTaken,'transfer'],
        ...(changed(before.cashDeposit) || changed(next.cashDeposit) ? [['Surplus added to cash',before.cashDeposit,next.cashDeposit,'transfer']] : []),
        ['Cash left before growth',before.cashLeft,next.cashLeft],
      ]}/>
      <div className="rf-total">{!changed(difference) ? 'Cash withdrawals stay the same' : difference > 0 ? 'Additional cash withdrawn' : 'Reduction in cash withdrawals'}
        <span>{money(Math.abs(difference))}</span></div>
      {soleSource && <p>{soleSource === 'surplus' ? 'No account withdrawals' : 'No other account withdrawals'} increase in {yearInText(row.year,next)}.</p>}
    </div>
    <div className={'rf-reserve'+(low ? ' rf-low' : '')}>
      <h4>{status==='off' ? 'How much cash is set aside?' : low ? 'Cash is below your reserve'
        : status==='at' ? 'You’re at your cash reserve' : 'Your cash reserve is intact'}</h4>
      {next.reserve > 0 ? <>
        <dl>
          <div><dt>Cash left before growth</dt><dd>{money(next.cashLeft)}</dd></div>
          <div><dt>Cash reserve target</dt><dd>{money(next.reserve)}</dd></div>
          <div className="rf-total"><dt>{low ? 'Amount below target' : 'Available above reserve'}</dt><dd>{money(Math.abs(next.margin))}</dd></div>
        </dl>
        {changed(next.reserveUsed) ? <p>Your plan would use {balance(next.reserveUsed,'transfer')} from your cash reserve as a last resort.</p>
          : low ? <p>Your cash started the year below the target. The plan makes no withdrawals from the reserve.</p>
          : status==='at' ? <p>You’d still have <strong>{money(next.cashLeft)}</strong> in cash. All of it is set aside for your reserve.</p>
          : <p>Of the {money(next.cashLeft)} left after paying bills and taxes, you’d keep {money(next.reserve)} in reserve. That leaves <strong>{money(next.margin)}</strong> available above it.</p>}
      </> : <p>{next.configuredReserve > 0
        ? <>Your withdrawal order allows the full cash balance to be used, including your {money(next.configuredReserve)} reserve.</>
        : 'Your plan has no cash reserve target. The entire cash balance is available for withdrawals.'}</p>}
    </div>
  </div>;
}

function ReserveMargin({next}) {
  const status=reserveStatus(next);
  if (status==='off') return null;
  if (status==='at') return <strong className="rf-at">At reserve</strong>;
  if (status==='below') return <strong data-money="gap">{money(-next.margin)} below</strong>;
  return <>{money(next.margin)} above</>;
}

function ReserveOutlook({rows,real,plan,compared,onPick}) {
  const outlook=reserveOutlook(rows);
  if (!outlook) return null;
  const {first,last,nearby,extra}=outlook;
  const {inflation}=getDisplayInputs(plan);
  const priceChange=percent.format(Math.abs(inflation));
  const crossed=first?.next;
  const low=crossed && reserveStatus(crossed)==='below';
  const timing=first && yearInText(first.year,crossed);
  return <section className="rf-outlook" aria-label="Cash reserve by year">
    <h4>{!first ? 'Cash stays above your reserve through '+yearInText(last.year,last.next)
      : low ? 'Cash falls short of your reserve in '+timing
      : 'Cash first reaches your reserve in '+timing}</h4>
    <p>{inflation!==0 && (real
      ? <>Your target stays the same in today’s dollars. In future dollars it {inflation>0?'rises':'falls'} {priceChange} a year with inflation. </>
      : <>Your reserve target {inflation>0?'rises':'falls'} {priceChange} a year with inflation. </>)}
      {first ? low ? <>You’d have {money(crossed.cashLeft)} left in cash, {money(-crossed.margin)} below the {money(crossed.reserve)} target.</>
        : <>You’d still have <strong>{money(crossed.cashLeft)}</strong> in cash. That entire amount is your reserve.</>
        : <>You’d have {money(last.next.margin)} above your reserve in the last year of your plan.</>}</p>
    {first && <>
      <table className="rf-milestone">
        <thead><tr><th scope="col">Year and age</th><th scope="col">Cash left before growth</th><th scope="col">Reserve target</th><th scope="col">Cash vs. target</th></tr></thead>
        <tbody>{nearby.map(({year,next})=><tr key={year} className={year===first.year?'rf-first':undefined}>
          <th scope="row"><button type="button" className="text-action" onClick={()=>onPick(year)}>{yearLabel(year,next)}</button></th>
          <td><span aria-hidden="true">Cash left</span>{money(next.cashLeft)}</td>
          <td><span aria-hidden="true">Reserve target</span>{money(next.reserve)}</td>
          <td><span aria-hidden="true">Cash vs. target</span><ReserveMargin next={next}/></td>
        </tr>)}</tbody>
      </table>
      {extra ? <div className="rf-after">
        <strong>How would you pay the extra tax in {extra.year}?</strong>
        {(extra.fromAccounts || extra.soleSource==='surplus')
          ? <p><FundingExplanation row={extra}/></p>
          : <><p>Tax and penalties rise by {money(extra.tax)}. Your plan combines the year’s income and withdrawals to cover costs.</p>
            <FundingSources row={extra}/>
            {changed(extra.next.shortfall) && <p className="notice" data-level="problem">{money(extra.next.shortfall)} would still be needed for expenses.</p>}</>}
        <p>These differences are measured against {compared}. Funding can change each year.</p>
        <button type="button" className="text-action" onClick={()=>onPick(extra.year)}>See where the money comes from in {extra.year}</button>
      </div> : <p>The schedule shows no increase in income tax and penalties in years at or below the reserve.</p>}
    </>}
  </section>;
}

function FundingTable({rows, selected, onPick,compared}) {
  return <Fold title="Funding for all years" value={rows.length+(rows.length===1?' year':' years')}>
    <p>Select a year to see how you’d pay the tax. Amounts compare this schedule with {compared}. “At reserve” means all remaining cash is set aside.</p>
    <div className="rf-years" role="region" tabIndex={0} aria-label="Funding in each retirement year">
      <table>
        <thead><tr><th>Year and age</th><th>Moved to Roth IRA</th><th>Income tax and penalties</th>
          <th>Healthcare costs</th><th>Account withdrawals and other funding</th><th>Cash left before growth</th></tr></thead>
        <tbody>{rows.map(row => {
          const {next,year} = row;
          return <tr key={year} aria-current={selected===year ? 'true' : undefined}>
            <th scope="row"><button type="button" className="text-action" onClick={()=>onPick(year)}>{yearLabel(year,next)}</button></th>
            <td>{balance(next.conversion,'transfer')}</td>
            <td>Tax {direction(row.tax)}</td>
            <td>Cost {direction(row.medical)}</td>
            <td>{row.fromAccounts && row.movements.length>1 ? <FundingExplanation row={row}/> : <FundingSources row={row}/>}
              {changed(next.shortfall) && <strong>{balance(next.shortfall,'gap')} still needed for expenses</strong>}
            </td>
            <td>{money(next.cashLeft)}
              {next.reserve > 0 && <div className="rf-target">Target {money(next.reserve)}<br/><ReserveMargin next={next}/></div>}
            </td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  </Fold>;
}

export function RothFundingReview({current,choice,real,year,onYear,onBack,onEdit,actions}) {
  const existing=current.name==='No conversions';
  const baseline=existing?'No conversions':'Current plan';
  const compared=existing?'the same plan without conversions':'your current plan';
  const rows = useMemo(()=>reviewFunding(current.plan,choice.plan,real),[current.plan,choice.plan,real]);
  const picker = useRef(null);
  const row = rows.find(r=>r.year===year) || rows.find(r=>r.next.conversion || r.before.conversion) || rows[0];
  const count = rows.filter(r=>r.next.conversion > 0).length;
  const back = <button type="button" className="text-action" onClick={onBack}>Back to comparison</button>;
  if (!row) return <>{back}<p role="alert" className="notice" data-level="problem">Extend your plan through retirement to review how conversions would be funded.</p></>;
  const {next} = row;
  function pickYear(selected) {
    onYear(selected);
    picker.current.focus({preventScroll:true});
    picker.current.scrollIntoView({block:'center'});
  }
  return <div className="rf-review">
    <div className="rf-line"><h3>How you’d pay the tax on Roth conversions</h3>{back}</div>
    <div className="rf-line rf-picker">
      <div><strong>{choice.label || choice.name}</strong>: {count ? <>{balance(choice.conversion,'transfer')} over {count} {count===1 ? 'year' : 'years'}</> : 'No projected transfers'}, {real ? 'today’s dollars' : 'future dollars'}</div>
      <label>Review year <select ref={picker} value={row.year} onChange={event=>onYear(Number(event.target.value))}>
        {rows.map(r=><option value={r.year} key={r.year}>{yearLabel(r.year,r.next)}</option>)}
      </select></label>
    </div>
    <p>{existing ? 'To show the effect of your existing schedule, we compare it with ' : 'We compare this schedule with '}{compared}.</p>
    <FundingAnswer row={row} compared={compared}/>
    {next.cashFirst && row.soleSource==='cash' && <p>Cash comes first in your withdrawal order.</p>}
    {next.cashFirst && row.soleSource==='taxable' && next.margin<0.5 && row.before.margin<0.5 &&
      <p>Both plans use cash first. {next.reserve>0 ? 'No cash remains above your reserve target.' : 'No cash remains after the withdrawals already planned.'}</p>}
    <FundingDetails row={row} baseline={baseline}/>
    <div className="rf-transfer">
      {next.transfers.length ? <>
        {next.transfers.map(({owner,source,amount},i)=><div key={i}>{owner && <strong>{owner}: </strong>}{source} to Roth IRA <strong>{balance(amount,'transfer')}</strong></div>)}
        <span>The full conversion goes into the Roth IRA. Your plan accounts for tax separately.</span>
      </> : <>No conversion is projected in {yearInText(row.year,next)}.</>}
    </div>
    <CashReview row={row} baseline={baseline}/>
    <ReserveOutlook rows={rows} real={real} plan={choice.plan} compared={compared} onPick={pickYear}/>
    {!inheritedFundingName(choice.plan) && rows.some(r=>r.movements.some(a=>a.key==='inherited')) &&
      <p>To show your inherited account’s name here, go to <strong>Inheritances &amp; other changes</strong>, open the account and fill in <strong>Account or contract name</strong>.</p>}
    <FundingTable rows={rows} selected={row.year} compared={compared} onPick={pickYear}/>
    <h4>{existing ? 'Your plan already uses this schedule' : 'Use this schedule in your plan?'}</h4>
    {!existing && <p><strong>Apply to current plan</strong> updates your projections after you confirm.
      {' '}<strong>Save a separate plan</strong> creates a copy and leaves your current plan unchanged.</p>}
    <div className="rx-actions rf-actions">{actions}
      <button className="text-action" type="button" onClick={onEdit}>Edit yearly amounts</button>
    </div>
    <p>These choices only affect your plan. No money moves.</p>
  </div>;
}

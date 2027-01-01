import { yearLabel } from './yearLabels.js';
import { useId, useState } from 'react';
import { fmtMoneyFull } from '../finance/engine.js';
import { buildFundingExplanation, isCovered, withdrawalSummary } from './fundingModel.js';
import { moneyRole } from './moneyRoles.js';
import { accountSections } from './accountSections.js';
import './FundingExplanation.css';

const accountList = new Intl.ListFormat('en-US');

function WithdrawalOrder({ model }) {
  const { trace, order, rothOrder } = model;
  const split = trace.strategy === 'proportional';
  const List = split ? 'ul' : 'ol';
  const remaining = [...rothOrder];
  if (trace.reserve > 0 && trace.reserveAllowed) remaining.push('your cash reserve');
  remaining.push('available employer Roth accounts', 'HSA funds for other costs starting at age 65');
  return <>
    {split && <p>Each account covers a share based on its available balance.</p>}
    <List className="funding-order" aria-label={split ? 'Proportional withdrawals' : 'Withdrawal order'}>
      {order.map((label,index) => <li key={trace.order.main[index]}>
        {!split && `${index + 1}. `}{label}
      </li>)}
    </List>
    <p className="funding-order-tail">If costs remain, your plan checks {accountList.format(remaining)}, in that order. The planner sets the default order for Roth accounts and account owners.</p>
  </>;
}

export function FundingExplanation({ row, rows, onSelect, real, inflation, firstYear, onSettings, provisional = false, missingBudget = false, title = 'How expenses are covered', folded = false }) {
  const id = useId();
  const [showUnused, setShowUnused] = useState(false);
  const model = buildFundingExplanation(row);
  if (!model) return row?.phase === 'accumulation' ? <p className="funding-unavailable">You’re still working in this year. Choose a retirement year to see which accounts would cover your bills first.</p> : null;
  const {trace} = model;
  const factor = real ? Math.pow(1+inflation,row.year-firstYear) : 1;
  const money = value => fmtMoneyFull(value/factor);
  const amount = (value,role) => <span data-money={moneyRole(value/factor,role)}>{money(value)}</span>;
  const basis = real ? 'Today’s dollars' : 'Future dollars';
  const yearRows = rows?.filter(item => item.phase !== 'accumulation') ?? [];
  const visibleAccounts = model.accounts.filter(a => showUnused || a.used > 0.01);
  const costsCovered = isCovered(model,{provisional,missingBudget});
  const paidBy = [model.incomeTotal > 0 && 'income', model.withdrawn > 0 && 'account withdrawals'].filter(Boolean).join(' and ');
  const counted = [
    ['required withdrawals', model.required],
    ['scheduled SEPP payments', model.scheduled],
    ['HSA withdrawals for eligible healthcare', model.medical],
  ].filter(([,amount]) => amount > 0);
  return <section className="funding-explanation" aria-labelledby={folded ? undefined : id} aria-label={folded ? title : undefined}>
    <header className="funding-heading">
      <div>
        {!folded && <h3 id={id}>{title}</h3>}
        {!onSelect && <p>{yearLabel(row.year,row)}. {basis}</p>}
        <p className="funding-method">The planner has applied your withdrawal settings and recalculated taxes for the projected withdrawals. A different withdrawal order could change your lifetime costs.</p>
      </div>
      {onSelect && <label className="funding-year">Explain year <select value={row.year} onChange={event => onSelect(Number(event.target.value))}>
        {yearRows.map(item => <option key={item.year} value={item.year}>{yearLabel(item.year,item)}</option>)}
      </select></label>}
    </header>
    {row.schedule?.proceeds>0 && <p className="funding-method">Your home sale added {amount(row.schedule.proceeds,'in')} to cash in January. The amounts below show how much you draw from your accounts to cover expenses.</p>}
    {(provisional || model.provisional) && <p className="notice" data-level="warning">These figures could change. Please check your plan details{row.calculationNotice ? `: ${row.calculationNotice}` : '.'}</p>}
    <div className="funding-ledger">
      <section><h4>Costs to fund</h4><dl>
        <div><dt>Lifestyle and other spending</dt><dd>{amount(trace.spending-trace.healthcare,'out')}</dd></div>
        <div><dt>Healthcare after adjustments</dt><dd>{amount(trace.healthcare,'out')}</dd></div>
        <div><dt>Income taxes and penalties</dt><dd>{amount(trace.tax,'out')}</dd></div>
        <div className="funding-total"><dt>Total need</dt><dd>{amount(model.cost,'out')}</dd></div>
      </dl></section>
      <section><h4>Income and account withdrawals</h4><dl>
        {model.income.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{amount(value,'in')}</dd></div>)}
        {!model.income.length && <div><dt>Income</dt><dd>{money(0)}</dd></div>}
        <div><dt>Account withdrawals</dt><dd>{amount(model.withdrawn,'transfer')}</dd></div>
        <div className="funding-total"><dt>Total funding</dt><dd>{money(model.incomeTotal+model.withdrawn)}</dd></div>
      </dl></section>
    </div>
    {costsCovered && !model.surplus && <p className="funding-outcome"><strong>You’re covered this year.</strong> Your {paidBy} would pay the full {amount(model.cost,'out')}.</p>}
    {model.surplus > 0 && <p className="funding-outcome">{costsCovered && <><strong>You’re covered this year.</strong> </>}After spending and taxes, your plan would add <strong>{amount(model.surplus,'transfer')}</strong> to {model.surplusDestination === 'brokerage' ? 'your brokerage account' : 'Cash'}.</p>}
    {model.shortfall > 0 && <p className="notice" data-level="warning">After income and all withdrawals your plan allows, <strong>you’d still need {amount(model.shortfall,'gap')}</strong> to cover this year’s costs.</p>}
    {Math.abs(model.reconciliation) > 2 && <p className="notice" data-level="warning">The amounts available and the costs differ by {money(Math.abs(model.reconciliation))}, more than rounding can explain. Check the figures for this year.</p>}
    <section className="funding-priority">
      <h4>{trace.strategy === 'proportional' ? 'How your plan splits withdrawals' : 'Your plan’s withdrawal order'}</h4>
      <p>{model.phase} {(trace.strategy === 'cashFirst' || trace.strategy === 'preserveReserve') && !trace.preSs && 'Your plan now uses tax-deferred accounts before brokerage funds and cash. '}After counting {accountList.format(['income', ...counted.map(([label]) => label)])}, the planner applies your withdrawal settings to <strong>{amount(model.gap,'out')}</strong> in projected costs.</p>
      <WithdrawalOrder model={model} />
    </section>
    <div className="funding-policy">
      <section>
      <h4>{accountSections.reserve.title}</h4>
      <p><strong>{model.strategy}.</strong> {trace.strategy === 'cashFirst'
        ? `This withdrawal order sets no cash aside.${trace.configuredReserve > 0 ? ` Your cash reserve of ${money(trace.configuredReserve)} after inflation is inactive.` : ''}`
        : trace.reserve > 0 ? `${money(trace.reserve)} is the inflation-adjusted reserve target. ${money(Math.min(trace.cashBefore,trace.reserve))} of cash is protected before withdrawals. ${trace.reserveAllowed ? 'Your plan can use the cash reserve as a last resort.' : 'Your plan protects the cash reserve even if your other funds can’t cover all your expenses.'}` : 'You haven’t set a cash reserve.'}</p>
      {(row.reserveUsed || 0) > 0 && <p><strong>{amount(row.reserveUsed,'transfer')} of the reserve was used this year.</strong></p>}
      <button className="text-action" type="button" onClick={onSettings}>{accountSections.reserve.action}</button>
      </section>
      <section>
      <h4>Withdrawals already included</h4>
      <p>{counted.length
        ? <>The total for account withdrawals already includes {accountList.formatToParts(counted.map((_,i)=>String(i))).map(({type,value}) =>
          type === 'literal' ? value : <span key={value}>{amount(counted[value][1],'transfer')} in {counted[value][0]}</span>)}.</>
        : 'Your plan has no required or scheduled withdrawals for the year.'}</p>
      {row.inheritedFinalDistributionRequired && <p className="funding-deadline"><strong>Your inherited account has a deadline in {yearLabel(row.inheritedFinalDistributionYear,row)}.</strong> Under the payout rules in your plan, you’d withdraw the remaining balance even if you don’t need it all for expenses.</p>}
      </section>
    </div>
    <section className="funding-accounts">
      <div className="funding-accounts-heading">
        <h4>Projected withdrawals by account in {yearLabel(row.year,row)}</h4>
        <label><input type="checkbox" checked={showUnused} onChange={event => setShowUnused(event.target.checked)} />Show unused accounts</label>
      </div>
      {visibleAccounts.length ? visibleAccounts.map(a => <section key={a.key} className="funding-account">
        <div><h5>{a.label}</h5><small>{a.category}</small></div>
        <dl>
          <div><dt>Available</dt><dd>{money(a.available)}</dd></div>
          <div><dt>{a.restriction === 'medical' ? 'For eligible healthcare' : a.restriction === 'scheduled' ? 'Scheduled payment' : 'Required withdrawal'}</dt><dd>{amount(a.mandatoryUsed,'transfer')}</dd></div>
          <div><dt>Projected withdrawal</dt><dd>{amount(a.used,'transfer')}</dd></div>
        </dl>
        <p>{a.remainingBefore != null && <strong>{withdrawalSummary(a, money, costsCovered)} </strong>}{a.reasons.join(' ')}
          {a.remainingBefore != null && a.available - a.used > 0.01 && <> After the withdrawal, {money(a.available - a.used)} would remain available in {a.label} before growth.</>}
        </p>
      </section>) : <p>Your plan projects no account withdrawals for the year.</p>}
      <p className="funding-table-note">{basis}. “Available” shows the balance after Roth conversions and before withdrawals and growth, excluding your protected cash reserve. “Projected withdrawal” includes any required withdrawal or scheduled payment. We round each amount separately.</p>
    </section>
    {(row.conversion || 0) > 0 && <p className="funding-transfer"><strong>{amount(row.conversion,'transfer')} converted to Roth.</strong> The money moves between accounts, so it doesn’t pay any bills. We’ve included the effect on your taxes.</p>}
    {(row.earlyPenalty || 0) > 0 && <p className="notice" data-level="warning">With this withdrawal order, you could pay {amount(row.earlyPenalty,'out')} in early-withdrawal penalties. We’ve included them in taxes above. Your withdrawal order stays the same.</p>}
  </section>;
}

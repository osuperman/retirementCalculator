import { yearLabel } from './yearLabels.js';
import { useId, useState } from 'react';
import { fmtMoneyFull } from '../finance/engine.js';
import { buildFundingExplanation } from './fundingModel.js';
import './FundingExplanation.css';

export function FundingExplanation({ row, rows, onSelect, real, inflation, firstYear, onSettings, provisional = false, title = 'Why these accounts?' }) {
  const id = useId();
  const [showUnused, setShowUnused] = useState(false);
  const model = buildFundingExplanation(row);
  if (!model) return row?.phase === 'accumulation' ? <p className="funding-unavailable">You’re still working in this year. Choose a retirement year to see which accounts would cover your bills first.</p> : null;
  const {trace} = model;
  const factor = real ? Math.pow(1+inflation,row.year-firstYear) : 1;
  const money = value => fmtMoneyFull(value/factor);
  const yearRows = rows?.filter(item => item.phase !== 'accumulation') ?? [];
  const visibleAccounts = model.accounts.filter(a => showUnused || a.used > 0.01);
  return <section className="funding-explanation" aria-labelledby={id}>
    <header className="funding-heading">
      <div><h3 id={id}>{title}</h3><p>{row.year} · Age {row.age}{row.spouseAge != null ? ` · Spouse age ${row.spouseAge}` : ''} · {real ? "Today's dollars" : 'Future dollars'}</p></div>
      {onSelect && <label className="funding-year">Explain year <select value={row.year} onChange={event => onSelect(Number(event.target.value))}>
        {yearRows.map(item => <option key={item.year} value={item.year}>{item.year} · Age {item.age}{item.spouseAge != null ? ` / ${item.spouseAge}` : ''}</option>)}
      </select></label>}
    </header>
    {row.schedule?.proceeds>0 && <p className="funding-method">Your home sale added {money(row.schedule.proceeds)} to cash in January. The amounts below show how much you draw from your accounts to cover expenses.</p>}
    <p className="funding-method">We follow the withdrawal order in your plan and recalculate the tax as money comes out. Other withdrawal orders could produce different lifetime costs.</p>
    {(provisional || model.provisional) && <p className="funding-notice">These figures could change. Please check your plan details{row.calculationNotice ? `: ${row.calculationNotice}` : '.'}</p>}
    <div className="funding-ledger">
      <section><h4>Costs to fund</h4><dl>
        <div><dt>Lifestyle and other spending</dt><dd>{money(trace.spending-trace.healthcare)}</dd></div>
        <div><dt>Healthcare after adjustments</dt><dd>{money(trace.healthcare)}</dd></div>
        <div><dt>Income taxes and penalties</dt><dd>{money(trace.tax)}</dd></div>
        <div className="funding-total"><dt>Total need</dt><dd>{money(model.cost)}</dd></div>
      </dl></section>
      <section><h4>Where it comes from</h4><dl>
        {model.income.map(([label,amount]) => <div key={label}><dt>{label}</dt><dd>{money(amount)}</dd></div>)}
        {!model.income.length && <div><dt>Income</dt><dd>{money(0)}</dd></div>}
        <div><dt>Account withdrawals</dt><dd>{money(model.withdrawn)}</dd></div>
        <div className="funding-total"><dt>Total funding</dt><dd>{money(model.incomeTotal+model.withdrawn)}</dd></div>
      </dl></section>
    </div>
    {model.surplus > 0 && <p className="funding-outcome"><strong>{money(model.surplus)} saved to {model.surplusDestination}.</strong> That’s what’s left after spending and taxes.</p>}
    {model.shortfall > 0 && <p className="funding-notice"><strong>{money(model.shortfall)} still to cover.</strong> With this withdrawal order, you couldn’t take out enough to cover all your bills.</p>}
    {Math.abs(model.reconciliation) > 2 && <p className="funding-notice">The amounts available and the costs differ by {money(Math.abs(model.reconciliation))}, more than rounding can explain. Check the figures for this year.</p>}
    <div className="funding-policy">
      <h4>Your settings</h4>
      <p><strong>{model.strategy}.</strong> {trace.strategy === 'cashFirst'
        ? `This withdrawal order doesn’t protect a cash reserve${trace.configuredReserve > 0 ? `, including your ${money(trace.configuredReserve)} inflation-adjusted reserve` : ''}.`
        : trace.reserve > 0 ? `${money(trace.reserve)} is the inflation-adjusted reserve target. ${money(Math.min(trace.cashBefore,trace.reserve))} of cash is protected before withdrawals. ${trace.reserveAllowed ? 'Your plan can use this cash as a last resort.' : 'This cash stays in reserve even if your other funds can’t cover all your expenses.'}` : 'You haven’t set a minimum cash reserve.'}</p>
      {(row.reserveUsed || 0) > 0 && <p><strong>{money(row.reserveUsed)} of the reserve was used this year.</strong></p>}
      <button type="button" onClick={onSettings}>Change withdrawal settings</button>
      <h4>Withdrawals already included</h4>
      <p>{money(model.required)} in required distributions{model.scheduled > 0 ? `, ${money(model.scheduled)} in scheduled SEPP payments` : ''}{model.medical > 0 ? `, and ${money(model.medical)} from HSA-eligible healthcare withdrawals` : ''} contribute to this year's funding. These amounts are included in account withdrawals above.</p>
      {row.inheritedFinalDistributionRequired && <p className="funding-deadline"><strong>Your inherited account has a deadline in {yearLabel(row.inheritedFinalDistributionYear,row)}.</strong> Under the payout rules in your plan, you’d withdraw the remaining balance even if you don’t need it all for expenses.</p>}
      <h4>Which accounts cover the rest?</h4>
      <p>{model.phase} {trace.strategy !== 'proportional' && (trace.strategy === 'cashFirst' || trace.strategy === 'preserveReserve') && !trace.preSs && 'Your plan now uses tax-deferred accounts before brokerage funds and cash.'} After income and the withdrawals above, you’d still need <strong>{money(model.gap)}</strong>.</p>
      <p className="funding-order">{trace.strategy === 'proportional' ? `Balance-weighted split: ${model.order.join(' + ')}` : model.order.join(' → ')}</p>
      <p className="funding-order-tail">Then {model.rothOrder.join(' → ')}{trace.reserve > 0 && trace.reserveAllowed ? ' → permitted reserve access' : ''} → available employer Roth → HSA for other costs at age 65+. Roth preservation and owner order are planner defaults.</p>
    </div>
    <div className="funding-accounts-heading"><h4>Account decisions in {yearLabel(row.year,row)}</h4><label><input type="checkbox" checked={showUnused} onChange={event => setShowUnused(event.target.checked)} />Show unused accounts</label></div>
    <p className="funding-table-note">“Available” shows balances after conversions and before withdrawals and growth. It leaves out your protected cash reserve. “Used” already includes required withdrawals. We round each amount separately.</p>
    {visibleAccounts.length ? <table className="funding-accounts"><thead><tr><th scope="col">Account</th><th scope="col">Available</th><th scope="col">Required / allocated</th><th scope="col">Used</th><th scope="col">Why</th></tr></thead><tbody>
      {visibleAccounts.map(a => <tr key={a.key}><th scope="row">{a.label}<small>{a.category}</small></th><td data-label="Available">{money(a.available)}</td><td data-label="Required / allocated">{money(a.mandatoryUsed)}</td><td data-label="Used" className="funding-used">{money(a.used)}</td><td className="funding-reason">{a.remainingBefore != null && <strong>Remaining gap: {money(a.remainingBefore)}. </strong>}{a.reasons.join(' ')}</td></tr>)}
    </tbody></table> : <p>No account withdrawals were made this year.</p>}
    {(row.conversion || 0) > 0 && <p className="funding-transfer"><strong>{money(row.conversion)} converted to Roth.</strong> The money moves between accounts, so it doesn’t pay any bills. We’ve included the effect on your taxes.</p>}
    {(row.earlyPenalty || 0) > 0 && <p className="funding-notice">With this withdrawal order, you could pay {money(row.earlyPenalty)} in early-withdrawal penalties. We’ve included them in taxes above. Your withdrawal order stays the same.</p>}
  </section>;
}

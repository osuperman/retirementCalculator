import { useId, useState } from 'react';
import { fmtMoneyFull } from '../finance/engine.js';
import { buildFundingExplanation } from './fundingModel.js';
import './FundingExplanation.css';

export function FundingExplanation({ row, rows, onSelect, real, inflation, firstYear, onSettings, provisional = false, title = 'Why these accounts?' }) {
  const id = useId();
  const [showUnused, setShowUnused] = useState(false);
  const model = buildFundingExplanation(row);
  if (!model) return row?.phase === 'accumulation' ? <p className="funding-unavailable">This is a working year. Choose a retirement year for the withdrawal-order explanation.</p> : null;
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
    <p className="funding-method">The planner follows a preset order and recalculates the tax needed to fund it. It does not search for the best lifetime withdrawal strategy.</p>
    {(provisional || model.provisional) && <p className="funding-notice">This explanation follows a provisional projection. Review unresolved financial details{row.calculationNotice ? `: ${row.calculationNotice}` : '.'}</p>}
    <div className="funding-ledger">
      <section><h4>Costs to fund</h4><dl>
        <div><dt>Lifestyle and other spending</dt><dd>{money(trace.spending-trace.healthcare)}</dd></div>
        <div><dt>Healthcare, after modeled adjustments</dt><dd>{money(trace.healthcare)}</dd></div>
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
    {model.surplus > 0 && <p className="funding-outcome"><strong>{money(model.surplus)} saved to {model.surplusDestination}.</strong> Funding exceeded spending and taxes.</p>}
    {model.shortfall > 0 && <p className="funding-notice"><strong>{money(model.shortfall)} remains unfunded.</strong> Available withdrawals under this policy did not cover the need.</p>}
    {Math.abs(model.reconciliation) > 2 && <p className="funding-notice">The recorded funding and costs differ by {money(Math.abs(model.reconciliation))} beyond rounding. Review this year's calculation details.</p>}
    <div className="funding-policy">
      <h4>Your settings</h4>
      <p><strong>{model.strategy}.</strong> {trace.strategy === 'cashFirst'
        ? `The reserve setting is ignored in this mode${trace.configuredReserve > 0 ? `, including your ${money(trace.configuredReserve)} inflation-adjusted reserve` : ''}.`
        : trace.reserve > 0 ? `${money(trace.reserve)} is the inflation-adjusted reserve target. ${money(Math.min(trace.cashBefore,trace.reserve))} of cash is protected before withdrawals. ${trace.reserveAllowed ? 'Last-resort access is enabled.' : 'Last-resort access is off; a shortfall is allowed instead of using the reserve.'}` : 'No minimum cash reserve is configured.'}</p>
      {(row.reserveUsed || 0) > 0 && <p><strong>{money(row.reserveUsed)} of the reserve was used this year.</strong></p>}
      <button type="button" onClick={onSettings}>Change withdrawal settings</button>
      <h4>Required and allocated withdrawals</h4>
      <p>{money(model.required)} in required distributions{model.scheduled > 0 ? `, ${money(model.scheduled)} in scheduled SEPP payments` : ''}{model.medical > 0 ? `, and ${money(model.medical)} from HSA-eligible healthcare withdrawals` : ''} contribute to this year's funding. These amounts are included in account withdrawals above.</p>
      {row.inheritedFinalDistributionRequired && <p className="funding-deadline"><strong>Inherited-account deadline: {row.inheritedFinalDistributionYear}.</strong> The remaining balance must be distributed under your modeled payout rules, even if spending does not require all of it.</p>}
      <h4>Preset priorities for the remaining gap</h4>
      <p>{model.phase} {trace.strategy !== 'proportional' && (trace.strategy === 'cashFirst' || trace.strategy === 'preserveReserve') && !trace.preSs && 'Tax-deferred accounts now precede taxable brokerage and cash.'} The remaining gap after income and the allocations above is <strong>{money(model.gap)}</strong>.</p>
      <p className="funding-order">{trace.strategy === 'proportional' ? `Balance-weighted split: ${model.order.join(' + ')}` : model.order.join(' → ')}</p>
      <p className="funding-order-tail">Then {model.rothOrder.join(' → ')}{trace.reserve > 0 && trace.reserveAllowed ? ' → permitted reserve access' : ''} → available employer Roth → HSA for other costs at age 65+. Roth preservation and owner order are planner defaults.</p>
    </div>
    <div className="funding-accounts-heading"><h4>Account decisions in {row.year}</h4><label><input type="checkbox" checked={showUnused} onChange={event => setShowUnused(event.target.checked)} />Show unused accounts</label></div>
    <p className="funding-table-note">Available amounts are recorded before withdrawals and growth, after conversion allocations. Cash availability excludes the protected reserve. Required amounts are part of “Used,” not extra withdrawals. Amounts are rounded separately.</p>
    {visibleAccounts.length ? <table className="funding-accounts"><thead><tr><th scope="col">Account</th><th scope="col">Available</th><th scope="col">Required / allocated</th><th scope="col">Used</th><th scope="col">Why</th></tr></thead><tbody>
      {visibleAccounts.map(a => <tr key={a.key}><th scope="row">{a.label}<small>{a.category}</small></th><td data-label="Available">{money(a.available)}</td><td data-label="Required / allocated">{money(a.mandatoryUsed)}</td><td data-label="Used" className="funding-used">{money(a.used)}</td><td className="funding-reason">{a.remainingBefore != null && <strong>Remaining gap: {money(a.remainingBefore)}. </strong>}{a.reasons.join(' ')}</td></tr>)}
    </tbody></table> : <p>No account withdrawals were made this year.</p>}
    {(row.conversion || 0) > 0 && <p className="funding-transfer"><strong>{money(row.conversion)} converted to Roth.</strong> This moves money between accounts and is excluded from funding. Its tax effects are included in the tax calculation.</p>}
    {(row.earlyPenalty || 0) > 0 && <p className="funding-notice">The selected order incurs {money(row.earlyPenalty)} in modeled early-withdrawal penalties, included in taxes above. The order does not automatically change to avoid them.</p>}
  </section>;
}

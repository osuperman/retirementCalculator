import { useState } from 'react';
import { NumericField } from './PlannerWorkspace.jsx';
import { monthlyBudget } from '../finance/schedule.js';
import { fmtMoneyFull } from '../finance/engine.js';
import './PlanningPanel.css';

const sections = [
  ['Housing and loans', 'Mortgage payments start in the first projection year. Enter home sale proceeds after taxes, payoff and replacement housing. The sale closes in January.', [
    ['mortgageBalance', 'Mortgage principal ($)'], ['mortgageApr', 'Mortgage APR (%)', 100],
    ['mortgageMonths', 'Months remaining', 600], ['saleYear', 'Sale year', 2200],
    ['netProceeds', 'Net proceeds ($)'],
  ]],
  ['Healthcare and other expenses', 'Enter extra costs in working or retirement years. Care costs use today’s dollars. Leave medical inflation blank to follow plan inflation.', [
    ['healthInflation', 'Medical inflation (%)', 100], ['careYear', 'Care starts', 2200],
    ['careYears', 'Years of care', 99], ['careCost', 'Annual care ($)'],
    ['expenseYear', 'One-time expense year', 2200], ['expenseMonth', 'Month (1–12)', 12],
    ['expenseAmount', 'One-time cost ($ nominal)'],
  ]],
  ['Taxes and giving', 'New York applies until the move year. The destination uses a flat effective rate on modeled income. Use zero for no state income tax. Enter eligible annual direct IRA gifts after any required offsets. Gifts start in retirement once age 70½ is reached and reduce IRA distributions still due. The projection caps gifts at $111,000 per eligible owner annually.', [
    ['moveYear', 'Move year', 2200], ['destinationRate', 'Destination rate (%)', 100],
    ['withholding', 'Annual withholding ($)'], ['annualQcd', 'Primary IRA gift ($)'], ['spouseQcd', 'Spouse IRA gift ($)'],
  ]],
  ['Investment fees and allocation', 'Fees apply annually to invested balances. Stock weights override the portfolio mix in advanced stock and bond simulations and historical replays. The remainder goes to bonds with annual rebalancing. Blank fields follow the portfolio mix.', [
    ['investmentFee', 'Annual fee (%)', 100], ['taxableStockWeight', 'Brokerage stocks (%)', 100],
    ['employerStockWeight', 'Pretax plan stocks (%)', 100], ['iraStockWeight', 'Traditional IRA stocks (%)', 100],
    ['rothStockWeight', 'Roth stocks (%)', 100], ['hsaStockWeight', 'HSA stocks (%)', 100],
  ]],
];

export default function CashFlowPanel({ inputs, results, update }) {
  const couple = inputs.mode === 'couple';
  const plan = couple ? inputs.couple.shared : inputs;
  const [year, setYear] = useState(null);
  const rows = results.yearlyData;
  const row = rows.find(item => item.year === year) ?? rows[0];
  const first = results.yearlyData[0];
  const owners = couple ? ['primary', 'spouse'] : ['individual'];
  return <div className="planning-study bg-white rounded-lg border border-slate-200">
    <h2>Cash flow assumptions</h2>
    {sections.map(([title, description, fields]) => <details key={title} className="border-b border-slate-200 py-3">
      <summary className="cursor-pointer font-semibold">{title}</summary>
      <p>{description}</p>
      <div className="flex flex-wrap gap-4">{fields.map(([key, label, max]) => {
        if (!couple && key === 'spouseQcd') return null;
        const scale = max === 100 ? 100 : 1;
        const min = key === 'expenseMonth' ? 1 : 0;
        return <label key={key}>{label}
          <NumericField nullable value={plan[key] == null ? null : Number((plan[key]*scale).toFixed(6))}
            min={min} max={max} step={scale === 100 ? 0.01 : 1}
            onValue={value => update(key)(value == null ? null :
              Math.min(max ?? 1e12, Math.max(min, scale === 100 ? value : Math.round(value))) / scale)} />
        </label>;
      })}</div>
    </details>)}
    {first && <details className="border-b border-slate-200 py-3">
      <summary className="cursor-pointer font-semibold">Requested and applied contributions in {first.year}</summary>
      <div className="planning-scroll"><table>
        <thead><tr><th>Account</th><th>Requested</th><th>Applied</th></tr></thead>
        <tbody>{owners.map(owner => {
          const person = couple ? inputs.couple[owner] : inputs;
          const amounts = couple ? first.ownerDetails?.[owner] : first;
          return [['401(k)', person.contrib401k, amounts?.contribution401kApplied],
            ['Employer match', person.contribMatch, amounts?.contributionMatchApplied],
            ['HSA', person.contribHsa, amounts?.contributionHsaApplied]].map(([label, request, applied]) =>
              <tr key={owner + label}><td>{couple ? person.name + ' ' : ''}{label}</td>
                <td>{fmtMoneyFull(request || 0)}</td><td>{fmtMoneyFull(applied || 0)}</td></tr>);
        })}</tbody>
      </table></div>
    </details>}
    {row && <>
      <div className="flex items-center gap-4 mt-5">
        <h2>Monthly budget</h2>
        <select aria-label="Budget year" value={row.year} onChange={event => setYear(Number(event.target.value))}>
          {rows.map(item => <option key={item.year}>{item.year}</option>)}
        </select>
      </div>
      <p>Nominal dollars. Positive gaps need portfolio funding. Monthly amounts approximate the annual totals. Recurring expenses and some income sources are spread evenly. Negative gaps indicate surplus. Tax reserves use four installments after withholding.</p>
      {row.grossSalary>0 && <details className="my-3">
        <summary className="cursor-pointer font-semibold">Annual pay and household cash</summary>
        <p>Take-home pay is after payroll tax, salary income tax and employee contributions. In full working years the projection only adds tax above the salary baseline. In retirement years it includes all modeled income tax.</p>
        <dl className="grid grid-cols-2 gap-1">{Object.entries({
          'Gross salary':row.grossSalary, 'Payroll tax including part-time work':row.ficaTax,
          'Salary income tax':row.salaryIncomeTax, 'Additional savings':row.payrollSavings,
          'Take-home after savings':row.netSalary, 'Pay spent outside plan':row.unassignedPay,
          'Pay assigned to household':row.wageContribution, 'Working living costs':row.workingCosts,
          'Care':row.schedule.care, 'One-time purchases':row.schedule.oneTime,
          'Card payments including upfront payoff':row.debtPayment, 'Unpaid scheduled installment':row.unpaidInstallment,
          'Reinvested surplus':row.surplusToTaxable || row.surplusToCash, 'New unmet need':row.unmetCashFlow,
        }).map(([name,value])=><div className="contents" key={name}><dt>{name}</dt><dd>{fmtMoneyFull(value || 0)}</dd></div>)}</dl>
      </details>}
      {row.excludedEstate>0 && <p>{fmtMoneyFull(row.excludedEstate)} in retirement assets was set aside at death pending confirmation of ownership.</p>}
      {couple && ['primary','spouse'].map(key=>{
        const detail=row.ownerDetails?.[key], b=detail?.benefits;
        return b && (b.spousal>0 || b.survivor>0) ? <p key={key}>{detail.name || key} · Own Social Security {fmtMoneyFull(b.own)} · Spousal supplement {fmtMoneyFull(b.spousal)} · Survivor supplement {fmtMoneyFull(b.survivor)} · Additional amount withheld {fmtMoneyFull(b.withheld)}</p> : null;
      })}
      {row.inheritanceReceived > 0 && <p>January inheritance of {fmtMoneyFull(row.inheritanceReceived)} is included in available cash. The gap shows how much you need to draw from savings.</p>}
      <div className="planning-scroll"><table>
        <thead><tr>{['Month', 'Income', 'Expenses', 'Tax reserve', 'Gap', 'Cumulative gap'].map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{monthlyBudget(row, plan, inputs).map(month => <tr key={month.month}>
          <td>{new Date(2000, month.month - 1, 1).toLocaleString('en-US', {month:'long'})}</td>
          {[month.income, month.expenses, month.tax, month.need, month.running].map((amount, index) => <td key={index}>{fmtMoneyFull(amount)}</td>)}
        </tr>)}</tbody>
      </table></div>
      <p>Mortgage payments {fmtMoneyFull(row.schedule.payment)} · Remaining principal {fmtMoneyFull(row.schedule.mortgageBalance)} · Net sale proceeds {fmtMoneyFull(row.schedule.proceeds)} · IRA gifts {fmtMoneyFull(row.qcd || 0)} · Card interest {fmtMoneyFull(row.debtInterest)} · Card balance {fmtMoneyFull(row.debtBalance)}</p>
    </>}
  </div>;
}

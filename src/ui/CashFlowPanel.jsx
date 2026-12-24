import { useState } from 'react';
import { NumericField } from './PlannerWorkspace.jsx';
import { mortgageYear, monthlyBudget } from '../finance/schedule.js';
import { HOME_COSTS } from '../finance/policy.js';
import { fmtMoneyFull } from '../finance/engine.js';
import { COST_SECTIONS } from './navigation.js';
import './PlanningPanel.css';

const sections = [
  // Text between the fields is a heading.
  [COST_SECTIONS[0], 'Enter every cost of owning your home here. Skip this part if you rent.', [
    'Bills you pay every year, at today’s prices',
    ['homeInsurance', 'Home insurance ($)'], ['homeSchoolTax', 'School taxes ($)'],
    ['homePropertyTax', 'City, town and county taxes ($)'], ['homeFees', 'HOA or condo fees ($)'],
    ['homeRepairs', 'Repairs and upkeep ($)'],
    'Your mortgage, if you have one',
    ['mortgageBalance', 'What you still owe ($)'], ['mortgageApr', 'Interest rate (%)', 100],
    ['mortgageMonths', 'Months of payments left', 600],
    'If you plan to sell',
    ['saleYear', 'Year you sell', 2200], ['netProceeds', 'Money you keep from the sale ($)'],
  ]],
  [COST_SECTIONS[1], 'Enter yearly care costs at today’s prices. Enter a one-time cost at the price you expect in that year. Leave the health cost rate blank to use your normal inflation rate.', [
    ['healthInflation', 'How fast health costs rise each year (%)', 100], ['careYear', 'Year care starts', 2200],
    ['careYears', 'Years of care', 99], ['careCost', 'Yearly cost of care ($)'],
    ['expenseYear', 'Year of a one-time cost', 2200], ['expenseMonth', 'Month of that cost (1–12)', 12],
    ['expenseAmount', 'Amount of that cost ($)'],
  ]],
  [COST_SECTIONS[2], 'We use New York taxes until the year you move. After that, we use one flat rate on your income. Enter 0 if your new state has no income tax. For gifts sent straight from an IRA to a charity, enter only the yearly amount that qualifies. Gifts start once you are retired and 70½, count toward your required withdrawals, and are capped at $111,000 per person a year.', [
    ['moveYear', 'Year you move to another state', 2200], ['destinationRate', 'Tax rate in the new state (%)', 100],
    ['withholding', 'Tax taken out of your payments each year ($)'], ['annualQcd', 'Yearly gift from your IRA to charity ($)'], ['spouseQcd', 'Yearly gift from your spouse’s IRA to charity ($)'],
  ]],
  [COST_SECTIONS[3], 'Fees come out of your investments each year. The stock shares are used only in the detailed tests under “What if markets fall?”. The rest is in bonds, reset once a year. Leave a box blank to use the overall mix.', [
    ['investmentFee', 'Yearly fee (%)', 100], ['taxableStockWeight', 'Brokerage account in stocks (%)', 100],
    ['employerStockWeight', 'Work plan in stocks (%)', 100], ['iraStockWeight', 'Traditional IRA in stocks (%)', 100],
    ['rothStockWeight', 'Roth accounts in stocks (%)', 100], ['hsaStockWeight', 'HSA in stocks (%)', 100],
  ]],
];

function BudgetActivity({ row }) {
  const extra = row.schedule.additional;
  const deposits = [
    ['Inheritance', row.inheritanceReceived],
    ['Primary home sale', row.schedule.proceeds],
    ['Other property sales after costs and payoff', extra?.sale],
  ].filter(([, amount]) => amount > 0);
  const costs = [
    ['Ownership costs', extra?.annualCosts], ['Mortgage and installment payments', extra?.payments],
    ['January purchase cash', extra?.purchaseCash], ['January sale shortfall', extra?.saleDeficit],
  ].filter(([, amount]) => amount > 0);
  const list = items => items.map(([name, amount]) => name + ' ' + fmtMoneyFull(amount)).join(' · ');
  return <>
    {deposits.length > 0 && <p><strong>January deposits to cash.</strong> {list(deposits)}. These deposits are available for bills and stay out of monthly income.</p>}
    {extra?.rent > 0 && <p><strong>Rental income.</strong> The table spreads {fmtMoneyFull(extra.rent)} in after-tax rent across the year. The annual projection adds it to cash upfront.</p>}
    {costs.length > 0 && <p><strong>Other property and debt included in bills.</strong> {list(costs)}.</p>}
    {(extra?.mortgageBalance > 0 || extra?.debtBalance > 0) && <p>Other mortgages still owed {fmtMoneyFull(extra.mortgageBalance)} · Installment debt left {fmtMoneyFull(extra.debtBalance)}</p>}
  </>;
}

export default function CashFlowPanel({ inputs, results, update }) {
  const couple = inputs.mode === 'couple';
  const plan = couple ? inputs.couple.shared : inputs;
  const [year, setYear] = useState(null);
  const rows = results.yearlyData;
  const row = rows.find(item => item.year === year) ?? rows[0];
  const first = results.yearlyData[0];
  const homeBills = HOME_COSTS.reduce((sum, key) => sum + (plan[key] || 0), 0);
  const mortgage = mortgageYear(plan.mortgageBalance, plan.mortgageApr || 0, plan.mortgageMonths, 0).payment;
  const people = couple ? [inputs.couple.primary, inputs.couple.spouse] : [inputs];
  // Without a salary, the projection pays working-year bills from savings.
  const salaryMissing = people.some(p => p.currentAge < p.retirementAge) && !people.some(p => p.salaryIncome > 0);
  const owners = couple ? ['primary', 'spouse'] : ['individual'];
  const contributions = key => owners.reduce((sum, owner) =>
    sum + ((couple ? row?.ownerDetails?.[owner] : row)?.[key] || 0), 0);
  return <div className="planning-study cost-sections bg-white rounded-lg border border-slate-200">
    <h2>Big costs to plan for</h2>
    <p>Open the parts that apply to you. Skip the rest.</p>
    {sections.map(([title, description, fields]) => <details key={title} data-settings-title={title} open={title === 'Your home' || undefined} className="my-3 rounded-lg border border-slate-200">
      <summary className="cursor-pointer font-semibold">{title}</summary>
      <p>{description}</p>
      <div className="flex flex-wrap gap-4">{fields.map(field => {
        if (typeof field === 'string') return <h3 key={field} className="w-full font-semibold">{field}</h3>;
        const [key, label, max] = field;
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
            {title === 'Your home' && salaryMissing && homeBills + mortgage > 0 && <p role="alert" className="rounded border border-amber-300 bg-amber-50 p-3 text-amber-950">
        <strong>Enter your salary first.</strong> You have not retired yet, and no salary is entered. Until you add it under Your information → Income, the plan pays these bills from your savings, so your results look worse than they should.
      </p>}
      {title === 'Your home' && <div className="help-note" role="status">
        {homeBills + mortgage > 0 && <p><strong>Your home costs {fmtMoneyFull(homeBills + mortgage)} in the first year:</strong> {fmtMoneyFull(homeBills)} in bills and {fmtMoneyFull(mortgage)} in mortgage payments.</p>}
        <p><strong>Don’t count these twice.</strong> If your yearly spending under Your information → Spending already includes home bills, take them out there.</p>
        <p>The yearly bills rise with inflation and continue after the mortgage is paid off. Mortgage payments stay the same. Both stop at the start of the year you sell. For the sale, enter what you keep after taxes, paying off the loan and buying your next home. If you will rent after you sell, the plan does not add rent. We don’t lower your income tax for property taxes or mortgage interest.</p>
        <p>If your mortgage payment includes taxes and insurance (escrow), enter them only in the yearly bills above.</p>
      </div>}
    </details>)}
    {first && <details data-settings-title={COST_SECTIONS[4]} className="my-3 rounded-lg border border-slate-200">
      <summary className="cursor-pointer font-semibold">{COST_SECTIONS[4]}</summary>
      <p>The law limits how much you can put in some accounts. This is what you entered and what we count for {first.year}.</p>
      <div className="planning-scroll"><table>
        <thead><tr><th>Account</th><th>You entered</th><th>We count</th></tr></thead>
        <tbody>{owners.map(owner => {
          const person = couple ? inputs.couple[owner] : inputs;
          const amounts = couple ? first.ownerDetails?.[owner] : first;
          return [['401(k)', person.contrib401k, amounts?.contribution401kApplied],
            ['Employer match', person.contribMatch, amounts?.contributionMatchApplied],
            ['HSA', person.contribHsa, amounts?.contributionHsaApplied]].map(([label, request, applied]) =>
              <tr key={owner + label}><td>{couple ? person.name + ' ' : ''}{label}</td>
                <td>{fmtMoneyFull(request || 0)}</td><td>{fmtMoneyFull(applied || 0)}</td></tr>);
        })}
        {(first.additionalSavingsRequested > 0 || first.additionalSavings > 0) &&
          <tr><td>Extra IRA and brokerage savings</td><td>{fmtMoneyFull(first.additionalSavingsRequested)}</td><td>{fmtMoneyFull(first.additionalSavings)}</td></tr>}
        </tbody>
      </table></div>
    </details>}
    {row && <details data-settings-title={COST_SECTIONS[5]} className="my-3 rounded-lg border border-slate-200">
      <summary className="cursor-pointer font-semibold">{COST_SECTIONS[5]}</summary>
      <div className="flex items-center gap-4 mt-3">
        <strong>Year</strong>
        <select aria-label="Budget year" value={row.year} onChange={event => setYear(Number(event.target.value))}>
          {rows.map(item => <option key={item.year}>{item.year}</option>)}
        </select>
      </div>
      <p>These are future dollars. “Needed from savings” is what your income does not cover that month. A minus sign means money left over. We spread most yearly amounts evenly, and set tax aside in four payments.</p>
      {row.grossSalary>0 && <details className="my-3">
        <summary className="cursor-pointer font-semibold">Your pay for the year</summary>
        <p>Take-home pay is what is left after taxes and the savings that come out of your paycheck.</p>
        <dl className="grid grid-cols-2 gap-1">{Object.entries({
          'Salary before tax':row.grossSalary, 'Social Security and Medicare tax':row.ficaTax,
          'Income tax on your salary':row.salaryIncomeTax, '401(k) savings':contributions('contribution401kApplied'),
          'HSA savings':contributions('contributionHsaApplied'), 'Extra IRA and brokerage savings':row.payrollSavings,
          'Employer match added to savings':contributions('contributionMatchApplied'),
          'Take-home pay':row.netSalary, 'Pay we assume you spend':row.unassignedPay,
          'Pay used for bills':row.wageContribution, 'Living costs while working':row.workingCosts,
          'Home bills':row.schedule.home, 'Mortgage payments':row.schedule.payment, 'Care':row.schedule.care, 'One-time costs':row.schedule.oneTime,
          'Credit card payments':row.debtPayment, 'Card payment you could not make':row.unpaidInstallment,
          'Bills you could not pay':row.unmetCashFlow,
        }).map(([name,value])=><div className="contents" key={name}><dt>{name}</dt><dd>{fmtMoneyFull(value || 0)}</dd></div>)}</dl>
      </details>}
      {row.excludedEstate>0 && <p>{fmtMoneyFull(row.excludedEstate)} in retirement accounts is left out after a death, until you choose who gets it.</p>}
      {couple && ['primary','spouse'].map(key=>{
        const detail=row.ownerDetails?.[key], b=detail?.benefits;
        return b && (b.spousal>0 || b.survivor>0) ? <p key={key}>{detail.name || key} · Own Social Security {fmtMoneyFull(b.own)} · Added spousal benefit {fmtMoneyFull(b.spousal)} · Added survivor benefit {fmtMoneyFull(b.survivor)} · Held back because of work {fmtMoneyFull(b.withheld)}</p> : null;
      })}
      <BudgetActivity row={row} />
      {row.surplusToCash > 0 && <p>Extra money saved to cash {fmtMoneyFull(row.surplusToCash)}.</p>}
      {row.surplusToTaxable > 0 && <p>Extra money saved to your brokerage account {fmtMoneyFull(row.surplusToTaxable)}.</p>}
      <div className="planning-scroll"><table>
        <thead><tr>{['Month', 'Income', 'Bills', 'Set aside for tax', 'Needed from savings', 'Total so far'].map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{monthlyBudget(row, plan, inputs).map(month => <tr key={month.month}>
          <td>{new Date(2000, month.month - 1, 1).toLocaleString('en-US', {month:'long'})}</td>
          {[month.income, month.expenses, month.tax, month.need, month.running].map((amount, index) => <td key={index}>{fmtMoneyFull(amount)}</td>)}
        </tr>)}</tbody>
      </table></div>
      <p>Home bills {fmtMoneyFull(row.schedule.home)} · Mortgage payments {fmtMoneyFull(row.schedule.payment)} · Mortgage still owed {fmtMoneyFull(row.schedule.mortgageBalance)} · Gifts from IRAs {fmtMoneyFull(row.qcd || 0)} · Card interest {fmtMoneyFull(row.debtInterest)} · Card debt left {fmtMoneyFull(row.debtBalance)}</p>
    </details>}
  </div>;
}

import { yearLabel, ageLabel } from './yearLabels.js';
import { Fragment, useRef } from 'react';
import { homeSaleFor } from './homeSale.js';
import { SaleNotice } from './HomeSale.jsx';
import { costDates } from './projectionView.js';
import { revealSection } from './revealSection.js';
import './PlanDetails.css';
import { NumericField } from './PlannerWorkspace.jsx';
import { mortgageYear, monthlyBudget } from '../finance/schedule.js';
import { HOME_COSTS } from '../finance/policy.js';
import { fmtMoneyFull } from '../finance/engine.js';
import { moneyRole } from './moneyRoles.js';
import { COST_SECTIONS } from './navigation.js';
import './PlanningPanel.css';

const sections = [
  // Text between the fields is a heading.
  [COST_SECTIONS[0], 'Enter rent, ownership costs or both if you expect to move. Leave rent dates blank for the whole plan. Rent starts in January at the price you enter and continues through December of the last rental year. Leave the increase blank to use inflation.', [
    'Rent an apartment or house',
    ['monthlyRent','Monthly rent in the first rental year ($)'],['rentGrowth','Yearly rent increase (%)',100],
    ['rentStartYear','First rental year',2450],['rentEndYear','Last rental year',2450],
    'If you own a home · Yearly bills at today’s prices',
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
  [COST_SECTIONS[3], 'Fees come out of your investments each year. The stock shares are used only in the detailed tests under “Simulate different markets”. The rest is in bonds, reset once a year. Leave a box blank to use the overall mix.', [
    ['investmentFee', 'Yearly fee (%)', 100], ['taxableStockWeight', 'Brokerage account in stocks (%)', 100],
    ['employerStockWeight', 'Workplace plan in stocks (%)', 100], ['iraStockWeight', 'Traditional IRA in stocks (%)', 100],
    ['rothStockWeight', 'Roth accounts in stocks (%)', 100], ['hsaStockWeight', 'HSA in stocks (%)', 100],
  ]],
];

const amountText = (value,role) => <span data-money={moneyRole(value,role)}>{fmtMoneyFull(value)}</span>;
const dateRoles = {saleYear:'in',careYear:'out',expenseYear:'out'};

function BudgetActivity({ row }) {
  const extra = row.schedule.additional;
  const gifts = row.schedule.bequests;
  const deposits = [
    ['Inheritance', gifts?.cash],
    ['Primary home sale', row.schedule.proceeds],
    ['Other property sales after costs and payoff', extra?.sale],
  ].filter(([, amount]) => amount > 0);
  const later = [['Cash',gifts?.closingCash],['Brokerage account',gifts?.closingTaxable]].filter(([, amount])=>amount>0);
  const costs = [
    ['Ownership costs', extra?.annualCosts], ['Mortgage and installment payments', extra?.payments],
    ['January purchase cash', extra?.purchaseCash], ['January sale shortfall', extra?.saleDeficit],
  ].filter(([, amount]) => amount > 0);
  const list = (items,role) => items.map(([name, amount],i) =>
    <Fragment key={name}>{i>0 && ' · '}{name} {amountText(amount,role)}</Fragment>);
  return <>
    {deposits.length > 0 && <p><strong>January deposits to cash.</strong> {list(deposits,'in')}. You can use these deposits to pay bills. We leave them out of monthly income to avoid counting them twice.</p>}
    {gifts?.taxable > 0 && <p><strong>January inheritance.</strong> We add {amountText(gifts.taxable,'in')} to your brokerage account before withdrawals.</p>}
    {later.length > 0 && <p><strong>Year-end inheritance deposits.</strong> {list(later,'in')}. This money can pay bills starting in January {row.year+1}.</p>}
    {extra?.rent > 0 && <p><strong>Rental income.</strong> The monthly view spreads {amountText(extra.rent,'in')} in after-tax rent across the year. The yearly view adds it to cash at the start of the year.</p>}
    {costs.length > 0 && <p><strong>Other property and debt included in bills.</strong> {list(costs,'out')}.</p>}
    {(extra?.mortgageBalance > 0 || extra?.debtBalance > 0) && <p>Other mortgages still owed {fmtMoneyFull(extra.mortgageBalance)} · Installment debt left {fmtMoneyFull(extra.debtBalance)}</p>}
  </>;
}

export default function CashFlowPanel({ inputs, results, update, selectedYear:year, onSelectYear:setYear, onGo, onYear, children }) {
  const couple = inputs.mode === 'couple';
  const plan = couple ? inputs.couple.shared : inputs;
  const root=useRef(null);
  const rows = results.yearlyData;
  const row = rows.find(item => item.year === year) ?? rows[0];
  const first = results.yearlyData[0];
  const sale=homeSaleFor(inputs,results);
  const alreadySold=first && plan.saleYear>0 && plan.saleYear<=first.year;
  const homeBills = HOME_COSTS.reduce((sum, key) => sum + (plan[key] || 0), 0);
  const mortgage = mortgageYear(plan.mortgageBalance, plan.mortgageApr || 0, plan.mortgageMonths, 0).payment;
  const people = couple ? [inputs.couple.primary, inputs.couple.spouse] : [inputs];
  // Without a salary, the projection pays working-year bills from your accounts.
  const salaryMissing = people.some(p => p.currentAge < p.retirementAge) && !people.some(p => p.salaryIncome > 0);
  const owners = couple ? ['primary', 'spouse'] : ['individual'];
  const contributions = key => owners.reduce((sum, owner) =>
    sum + ((couple ? row?.ownerDetails?.[owner] : row)?.[key] || 0), 0);
  const dates=costDates(plan,first?.year);
  const edit=field=>revealSection(root.current.querySelector('[data-cost-field="'+field+'"]'),true);
  return <div ref={root} className="cost-sections">
    {sections.map(([title, description, fields],index) => <Fragment key={title}>
      {index===1 && children}
      {index===2 && <h3>Other settings and monthly breakdown</h3>}
      <details data-settings-title={title} className="planning-study my-3 rounded-lg border border-slate-200">
      <summary className="cursor-pointer font-semibold">{title}{index===0 && ' · Rent, mortgage and bills'}</summary>
      <p>{description}</p>
      <div className="flex flex-wrap gap-4">{fields.map(field => {
        if (typeof field === 'string') return <h3 key={field} className="w-full font-semibold">{field}</h3>;
        const [key, label, max] = field;
        if (!couple && key === 'spouseQcd') return null;
        const scale = max === 100 ? 100 : 1;
        const min = key === 'expenseMonth' ? 1 : max===2450?1900:0;
        return <label key={key} data-cost-field={key}>{label} {key.endsWith("Year") && plan[key]>=1900 && <small>{ageLabel(plan[key],inputs)}</small>}
          <NumericField nullable wholeRange={max===2450?[1900,2450]:undefined} value={plan[key] == null ? null : Number((plan[key]*scale).toFixed(6))}
            min={min} max={max} step={scale === 100 ? 0.01 : 1}
            onValue={value => update(key)(value == null ? null :
              Math.min(max ?? 1e12, Math.max(min, scale === 100 ? value : Math.round(value))) / scale)} />
                </label>;
      })}</div>
      {title==='Your home' && <>
        {plan.monthlyRent>0 && <p role="status">Rent is separate from your working and retirement budgets. {homeBills+mortgage>0 && (!plan.saleYear || (plan.rentStartYear||first?.year)<plan.saleYear) && 'You also entered ownership costs. Both apply during overlapping years.'}</p>}
        <SaleNotice sale={sale} onSelect={onYear}/>
        {sale && <p>We add the money you keep to cash once. The balance at year end also reflects withdrawals, transfers and returns.</p>}
        {first && plan.saleYear>=1900 && (plan.saleYear<first.year || plan.saleYear>rows.at(-1).year) && <p role="status">The sale falls outside your projection. These years include no deposit from the sale.</p>}
        {!plan.saleYear && plan.netProceeds>0 && <p role="status">Choose a sale year to include this money in your portfolio.</p>}
      </>}
      {title === 'Your home' && !alreadySold && salaryMissing && homeBills + mortgage > 0 && <p role="alert" className="rounded border border-amber-300 bg-amber-50 p-3 text-amber-950">
        <strong>Enter your salary first.</strong> You have not retired yet, and no salary is entered. Until you add it under Edit my plan → Income, the plan pays these bills from your accounts, so your results look worse than they should.
      </p>}
      {title === 'Your home' && <div className="help-note" role="status">
        {!alreadySold && homeBills + mortgage > 0 && <p><strong>Your home costs {amountText(homeBills + mortgage,'out')} in the first year:</strong> {amountText(homeBills,'out')} in bills and {amountText(mortgage,'out')} in mortgage payments.</p>}
        <p>The yearly bills rise with inflation and continue after the mortgage is paid off. Mortgage payments stay the same. Both stop at the start of the year you sell. For the sale, enter what you keep after taxes, paying off the loan and buying your next home. If you plan to rent after selling, enter your monthly rent and first rental year above. We don’t lower your income tax for property taxes or mortgage interest.</p>
        <p>We calculate principal and interest from your loan terms. Enter taxes and insurance in yearly bills even if you pay them through escrow.</p>
      </div>}
    </details></Fragment>)}
    {!!dates.length && <div className="cost-dates">
      {dates.map(({label,year,field,amount,basis})=><button key={field} onClick={()=>edit(field)}>
        <strong>{yearLabel(year,inputs)}</strong>{label}{amount!=null && <small>{amountText(amount,dateRoles[field])} {basis}</small>}
        <span className="underline underline-offset-4">{field==='mortgageMonths'?'Edit months left':'Edit year'} →</span>
      </button>)}
    </div>}
    <p className="cost-links"><button onClick={()=>onGo({tab:'timeline'})}>See your timeline →</button></p>
    {first && <details data-settings-title={COST_SECTIONS[4]} className="planning-study my-3 rounded-lg border border-slate-200">
      <summary className="cursor-pointer font-semibold">{COST_SECTIONS[4]}</summary>
      <p>Some accounts have contribution limits. Compare what you entered with the amounts the planner counted for {yearLabel(first.year,first)}.</p>
      <div className="planning-scroll"><table>
        <thead><tr><th>Contribution</th><th>You entered</th><th>We count</th></tr></thead>
        <tbody>{owners.map(owner => {
          const person = couple ? inputs.couple[owner] : inputs;
          const amounts = couple ? first.ownerDetails?.[owner] : first;
          const name = person.name || (owner==='primary' ? 'Primary' : 'Spouse');
          return [[person.employerPlanLabel || 'Workplace plan', person.contrib401k, amounts?.contribution401kApplied],
            ['Employer match', person.contribMatch, amounts?.contributionMatchApplied],
            ['HSA', person.contribHsa, amounts?.contributionHsaApplied]].map(([label, request, applied],index) =>
              <tr key={owner + index}><td>{couple ? name + ' · ' : ''}{label}</td>
                <td>{amountText(request || 0,'transfer')}</td><td>{amountText(applied || 0,'transfer')}</td></tr>);
        })}
        {(first.additionalSavingsRequested > 0 || first.additionalSavings > 0) &&
          <tr><td>Additional IRA and brokerage contributions</td><td>{amountText(first.additionalSavingsRequested,'transfer')}</td><td>{amountText(first.additionalSavings,'transfer')}</td></tr>}
        </tbody>
      </table></div>
    </details>}
    {row && <details data-settings-title={COST_SECTIONS[5]} className="planning-study my-3 rounded-lg border border-slate-200">
      <summary className="cursor-pointer font-semibold">{COST_SECTIONS[5]}</summary>
      <div className="flex items-center gap-4 mt-3">
        <strong>Year</strong>
        <select aria-label="Budget year" value={row.year} onChange={event => setYear(Number(event.target.value))}>
          {rows.map(item => <option key={item.year} value={item.year}>{yearLabel(item.year,item)}</option>)}
        </select>
      </div>
      <p>“Withdrawal needed” shows how much you’d need to withdraw after using that month’s income. A negative amount means you have money left over. Figures are in future dollars. We split most yearly amounts evenly across the months and set aside taxes in four payments.</p>
      {row.grossSalary>0 && <details className="my-3">
        <summary className="cursor-pointer font-semibold">Your pay for the year</summary>
        <p>Take-home pay is what’s left after taxes and any contributions deducted from your paycheck.</p>
        <dl className="grid grid-cols-2 gap-1">{[
          ['Salary before tax',row.grossSalary,'in'], ['Social Security and Medicare tax',row.ficaTax,'out'],
          ['Income tax on your salary',row.salaryIncomeTax,'out'], ['Workplace contributions',contributions('contribution401kApplied'),'transfer'],
          ['HSA contributions',contributions('contributionHsaApplied'),'transfer'], ['Additional IRA and brokerage contributions',row.payrollSavings,'transfer'],
          ['Employer match',contributions('contributionMatchApplied'),'transfer'],
          ['Take-home pay',row.netSalary,'in'], ['Pay we assume you spend',row.unassignedPay,'out'],
          ['Pay used for bills',row.wageContribution,'in'], ['Living costs while working',row.workingCosts,'out'],
          ['Rent paid',row.schedule.rentPaid,'out'],
          ['Home bills',row.schedule.home,'out'], ['Mortgage payments',row.schedule.payment,'out'],
          ['Care',row.schedule.care,'out'], ['One-time costs',row.schedule.oneTime,'out'],
          ['Credit card payments',row.debtPayment,'out'], ['Card payment you could not make',row.unpaidInstallment,'gap'],
          ['Bills you could not pay',row.unmetCashFlow,'gap'],
        ].map(([name,value,role])=><div className="contents" key={name}><dt>{name}</dt><dd>{amountText(value || 0,role)}</dd></div>)}</dl>
      </details>}
      {row.excludedEstate>0 && <p>{fmtMoneyFull(row.excludedEstate)} in retirement accounts is left out after a death, until you choose who gets it.</p>}
      {couple && ['primary','spouse'].map(key=>{
        const detail=row.ownerDetails?.[key], b=detail?.benefits;
        return b && (b.spousal>0 || b.survivor>0) ? <p key={key}>{detail.name || key} · Own Social Security {amountText(b.own,'in')} · Added spousal benefit {amountText(b.spousal,'in')} · Added survivor benefit {amountText(b.survivor,'in')} · Held back because of work {fmtMoneyFull(b.withheld)}</p> : null;
      })}
      <BudgetActivity row={row} />
      {row.surplusToCash > 0 && <p>Your plan adds {amountText(row.surplusToCash,'transfer')} of leftover income to cash.</p>}
      {row.surplusToTaxable > 0 && <p>Your plan adds {amountText(row.surplusToTaxable,'transfer')} of leftover money to your brokerage account.</p>}
      <div className="planning-scroll"><table>
        <thead><tr>{['Month', 'Income', 'Bills', 'Set aside for tax', 'Withdrawal needed', 'Total so far'].map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{monthlyBudget(row, plan, inputs).map(month => <tr key={month.month}>
          <td>{new Date(2000, month.month - 1, 1).toLocaleString('en-US', {month:'long'})}
            {sale?.year===row.year && month.month===1 && <strong className="sale-amount">Home sale · {amountText(sale.amount,'in')} added to cash</strong>}
          </td>
          <td>{amountText(month.income,'in')}</td><td>{amountText(month.expenses,'out')}</td><td>{amountText(month.tax,'out')}</td>
          {/* These net figures can show a surplus or a need before any withdrawals. */}
          <td>{fmtMoneyFull(month.need)}</td><td>{fmtMoneyFull(month.running)}</td>
        </tr>)}</tbody>
      </table></div>
      {row.schedule.rentPaid>0 && <p>Rent paid this year · {amountText(row.schedule.rentPaid,'out')}</p>}
      <p>Home bills {amountText(row.schedule.home,'out')} · Mortgage payments {amountText(row.schedule.payment,'out')} · Mortgage still owed {fmtMoneyFull(row.schedule.mortgageBalance)} · Gifts from IRAs {amountText(row.qcd || 0,'out')} · Card interest {amountText(row.debtInterest,'out')} · Card debt left {fmtMoneyFull(row.debtBalance)}</p>
    </details>}
  </div>;
}

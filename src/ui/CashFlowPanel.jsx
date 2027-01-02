import { yearLabel, ageLabel } from './yearLabels.js';
import { AgeRoad } from './AgeRoad.jsx';
import { plateText } from './ageRoad.js';
import { Fragment, useContext, useRef } from 'react';
import { homeSaleFor } from './homeSale.js';
import { SaleNotice } from './HomeSale.jsx';
import { costDates } from './projectionView.js';
import { hasRetirementSpending } from './planStories.js';
import { revealSection } from './revealSection.js';
import './PlanDetails.css';
import { NumericField } from './PlannerWorkspace.jsx';
import { mortgageYear } from '../finance/schedule.js';
import { fmtMoneyFull, getDisplayInputs } from '../finance/engine.js';
import { moneyRole } from './moneyRoles.js';
import { COST_SECTIONS, costGroups } from './navigation.js';
import { ListSection } from './SectionList.jsx';
import { Fold } from './SectionRow.jsx';
import { EventPreviewButton } from './SpendingPreviews.jsx';
import { ReviewLinkContext } from './ReviewContext.js';
import { MonthlyCalendar } from './MonthlyCalendar.jsx';
import { annualHomeBills, contributionEntries, contributionsSummary, budgetSummary } from './sectionSummaries.js';
import { sections } from './costFields.js';
import { personName } from '../finance/fieldLabels.js';
import './PlanningPanel.css';

export function CostFields({fields,inputs,update}) {
  const plan=getDisplayInputs(inputs);
  return <div className="flex flex-wrap gap-4">{fields.map(field => {
    if (typeof field === 'string') return <h3 key={field} className="w-full font-semibold">{field}</h3>;
    if (field.note) return <p key={field.note} className="w-full m-0!">{field.note}</p>;
    const [key, label, max] = field;
    if (inputs.mode!=='couple' && key === 'spouseQcd') return null;
    const scale = max === 100 ? 100 : 1;
    const min = key === 'expenseMonth' ? 1 : max===2450?1900:0;
    return <label key={key} data-cost-field={key}>{label} {key.endsWith("Year") && plan[key]>=1900 && <small>{ageLabel(plan[key],inputs)}</small>}
      <NumericField nullable wholeRange={max===2450?[1900,2450]:undefined} value={plan[key] == null ? null : Number((plan[key]*scale).toFixed(6))}
        min={min} max={max} step={scale === 100 ? 0.01 : 1}
        onValue={value => update(key)(value == null ? null :
          Math.min(max ?? 1e12, Math.max(min, scale === 100 ? value : Math.round(value))) / scale)} />
    </label>;
  })}</div>;
}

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
    <Fragment key={name}>{i>0 && ', '}{name} {amountText(amount,role)}</Fragment>);
  return <>
    {deposits.length > 0 && <p><strong>January deposits to cash.</strong> {list(deposits,'in')}. You can use these deposits to pay bills. We leave them out of monthly income to avoid counting them twice.</p>}
    {gifts?.taxable > 0 && <p><strong>January inheritance.</strong> We add {amountText(gifts.taxable,'in')} to your brokerage account before withdrawals.</p>}
    {later.length > 0 && <p><strong>Year-end inheritance deposits.</strong> {list(later,'in')}. This money can pay bills starting in January {row.year+1}.</p>}
    {extra?.rent > 0 && <p><strong>Rental income.</strong> The monthly view spreads {amountText(extra.rent,'in')} in after-tax rent across the year. The yearly view adds it to cash at the start of the year.</p>}
    {costs.length > 0 && <p><strong>Other property and debt included in bills.</strong> {list(costs,'out')}.</p>}
    {(extra?.mortgageBalance > 0 || extra?.debtBalance > 0) && <p>Other mortgages still owed {fmtMoneyFull(extra.mortgageBalance)}. Installment debt left {fmtMoneyFull(extra.debtBalance)}</p>}
  </>;
}

export default function CashFlowPanel({ inputs, results, update, selectedYear:year, onSelectYear:setYear, onGo, onYear, onSetting, children,
  selectedMonth, onSelectMonth, onMonthlySource, monthlyFeedback, eventPreview }) {
  const couple = inputs.mode === 'couple';
  const plan = couple ? inputs.couple.shared : inputs;
  const root=useRef(null);
  const rows = results.yearlyData;
  const row = rows.find(item => item.year === year) ?? rows[0];
  const first = results.yearlyData[0];
  const entries = first && contributionEntries(inputs, first);
  const valid = results.summary.calculationValid;
  const sale=homeSaleFor(inputs,results);
  const alreadySold=first && plan.saleYear>0 && plan.saleYear<=first.year;
  const homeBills = annualHomeBills(plan) ?? 0;
  const mortgage = mortgageYear(plan.mortgageBalance, plan.mortgageApr || 0, plan.mortgageMonths, 0).payment;
  const people = couple ? [inputs.couple.primary, inputs.couple.spouse] : [inputs];
  // Without a salary, the projection pays working-year bills from your accounts.
  const salaryMissing = people.some(p => p.currentAge < p.retirementAge) && !people.some(p => p.salaryIncome > 0);
  const owners = couple ? ['primary', 'spouse'] : ['individual'];
  const contributions = key => owners.reduce((sum, owner) =>
    sum + ((couple ? row?.ownerDetails?.[owner] : row)?.[key] || 0), 0);
  const dates=costDates(plan,first?.year);
  const openSetting=useContext(ReviewLinkContext);
  const edit=field=>revealSection(root.current.querySelector('[data-cost-field="'+field+'"]'),true);
  return <div ref={root} className="cost-sections">
    {sections.map(([title, summarize, description, fields],index) => <Fragment key={title}>
      {index===1 && children}
      <ListSection title={title} group={index<2 ? costGroups.both : costGroups.moving} className="cost-section" {...summarize(inputs)}>
      <p>{index<2 && 'Enter each bill once. We use its dates to include it in the right years. '}{description}</p>
      <CostFields {...{fields,inputs,update}}/>
      {index===1 && eventPreview && <EventPreviewButton preview={eventPreview}/>}
      {title===COST_SECTIONS[0] && <>
        {plan.monthlyRent>0 && <p role="status">Rent is separate from your working and retirement budgets. {homeBills+mortgage>0 && (!plan.saleYear || (plan.rentStartYear||first?.year)<plan.saleYear) && 'You also entered ownership costs. Both apply during overlapping years.'}</p>}
        <SaleNotice sale={sale} onSelect={onYear}/>
        {sale && <p>We add the money you keep to cash once. The balance at year end also reflects withdrawals, transfers and returns.</p>}
        {first && plan.saleYear>=1900 && (plan.saleYear<first.year || plan.saleYear>rows.at(-1).year) && <p role="status">The sale falls outside your projection. These years include no deposit from the sale.{' '}
          <button type="button" className="text-action" onClick={()=>edit('saleYear')}>Edit sale year</button></p>}
        {!plan.saleYear && plan.netProceeds>0 && <p role="status"><button type="button" className="text-action" onClick={()=>edit('saleYear')}>Choose a sale year</button> to include this money in your portfolio.</p>}
      </>}
      {title === COST_SECTIONS[0] && !alreadySold && salaryMissing && homeBills + mortgage > 0 && <p role="alert" className="notice" data-level="warning">
        <strong>No salary is included before retirement.</strong> The plan uses your accounts to cover home costs. If you expect pay, add your yearly salary.{' '}
        {owners.map((owner,index)=>people[index].currentAge < people[index].retirementAge &&
          <button type="button" key={owner} className="text-action mr-3" onClick={()=>onSetting({owner,fields:['salaryIncome']})}>
            {couple ? 'Enter salary for '+personName(inputs,owner) : 'Enter your salary'}
          </button>)}
      </p>}
      {title === COST_SECTIONS[0] && !alreadySold && homeBills + mortgage > 0 && <div className="notice" role="status">
        <p><strong>Your home costs {amountText(homeBills + mortgage,'out')} in the first year:</strong> {amountText(homeBills,'out')} in bills and {amountText(mortgage,'out')} in mortgage payments.</p>
      </div>}
      {title === COST_SECTIONS[0] && <Fold title="How home costs are counted" value="Inflation, sale and taxes">
        <p>The yearly bills rise with inflation and continue after the mortgage is paid off. Mortgage payments stay the same. Both stop at the start of the year you sell. For the sale, enter what you keep after taxes, paying off the loan and buying your next home. If you plan to rent after selling, enter your monthly rent and first rental year above. We don’t lower your income tax for property taxes or mortgage interest.</p>
        <p>We calculate principal and interest from your loan terms. Enter taxes and insurance in yearly bills even if you pay them through escrow.</p>
      </Fold>}
    </ListSection></Fragment>)}
    {!!dates.length && <ListSection title={COST_SECTIONS[6]} group={costGroups.check} className="cost-section cost-dates"
      value={dates.length+(dates.length===1 ? ' date' : ' dates')}>
      {valid && <AgeRoad rows={rows} summary={results.summary} missingBudget={!hasRetirementSpending(inputs,results)}
        events={dates.map(({year,label})=>({year,label,type:'cost'}))}/>}
      <ul>{dates.map(({label,year,field,amount,basis})=>{
        const text=field==='mortgageMonths'?'Edit months left':'Edit year';
        return <li key={field}>
          <span className="tl-plate" aria-hidden="true"><b>{plateText(year,inputs)}</b></span>
          <span><strong>{label}</strong>, {yearLabel(year,inputs)}{amount!=null && <span className="cost-date-amount">{amountText(amount,dateRoles[field])} {basis}</span>}</span>
          <button type="button" className="text-action" aria-label={text+' for '+label} onClick={()=>openSetting({owner:couple?'shared':'individual',fields:[field]})}>{text}</button>
        </li>;
      })}</ul>
      <p className="cost-links"><button className="text-action" onClick={()=>onGo({tab:'timeline'})}>Open Financial timeline</button></p>
    </ListSection>}
    {first && <ListSection title={COST_SECTIONS[4]} group={costGroups.check} className="cost-section" {...valid && contributionsSummary(entries)}>
      <p>We calculate this from your entries. Some accounts have contribution limits. Compare what you entered with the amounts the planner counted for {yearLabel(first.year,first)}.</p>
      <div className="planning-scroll"><table>
        <thead><tr><th>Contribution</th><th>You entered</th><th>We count</th></tr></thead>
        <tbody>{entries.map(([label, request, applied], index) =>
          <tr key={index}><td>{label}</td>
            <td>{amountText(request || 0,'transfer')}</td><td>{amountText(applied || 0,'transfer')}</td></tr>
        )}</tbody>
      </table></div>
    </ListSection>}
    {row && <ListSection title={COST_SECTIONS[5]} group={costGroups.check} className="cost-section" {...valid && budgetSummary(row)}>
      <p>We calculate this from your entries.</p>
      <div className="flex flex-wrap items-center gap-3 mt-3">
        <strong>Year</strong>
        <select aria-label="Budget year" value={row.year} onChange={event => {
          onSelectMonth(null);
          setYear(Number(event.target.value));
        }}>
          {rows.map(item => <option key={item.year} value={item.year}>{yearLabel(item.year,item)}</option>)}
        </select>
        <strong>Future dollars</strong>
        <span>Select a month to see what’s included.</span>
      </div>
      <p>The calendar stays in future dollars when you change the dollar setting. A negative amount under “Withdrawal needed” means income left over.</p>
      <MonthlyCalendar {...{inputs,plan,row,rows,sale,selectedMonth,onSelectMonth,onMonthlySource,monthlyFeedback}}/>
      {row.grossSalary>0 && <Fold title="Your pay for the year" value={fmtMoneyFull(row.netSalary || 0)+' take-home pay'} amount={row.netSalary || 0} role="in">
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
      </Fold>}
      {row.excludedEstate>0 && <p>{fmtMoneyFull(row.excludedEstate)} in retirement accounts is left out after a death, until you choose who gets it.</p>}
      {couple && ['primary','spouse'].map(key=>{
        const detail=row.ownerDetails?.[key], b=detail?.benefits;
        return b && (b.spousal>0 || b.survivor>0) ? <p key={key}>{detail.name || key}: Own Social Security {amountText(b.own,'in')}, added spousal benefit {amountText(b.spousal,'in')}, added survivor benefit {amountText(b.survivor,'in')}, held back because of work {fmtMoneyFull(b.withheld)}</p> : null;
      })}
      <BudgetActivity row={row} />
      {row.surplusToCash > 0 && <p>Your plan adds {amountText(row.surplusToCash,'transfer')} of leftover income to cash.</p>}
      {row.surplusToTaxable > 0 && <p>Your plan adds {amountText(row.surplusToTaxable,'transfer')} of leftover money to your brokerage account.</p>}
      {row.schedule.rentPaid>0 && <p>Rent paid this year: {amountText(row.schedule.rentPaid,'out')}</p>}
      <p>Home bills {amountText(row.schedule.home,'out')}, mortgage payments {amountText(row.schedule.payment,'out')}, mortgage still owed {fmtMoneyFull(row.schedule.mortgageBalance)}, gifts from IRAs {amountText(row.qcd || 0,'out')}, card interest {amountText(row.debtInterest,'out')}, card debt left {fmtMoneyFull(row.debtBalance)}</p>
    </ListSection>}
  </div>;
}

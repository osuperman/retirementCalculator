import {isCommitment,loanError,loanTimeline,loanYearDetail,strategies} from './loanSchedule.js';

// The primary home continues using this same amortization calculation.
export function mortgageYear(balance, apr, months, offset, periodMonths = 12) {
  if (!(balance > 0 && months > 0) || offset >= months) return { payment: 0, remaining: 0 };
  const rate = apr / 12;
  const payment = rate ? balance * rate / -Math.expm1(-months * Math.log1p(rate)) : balance / months;
  const count = Math.min(periodMonths, months - offset);
  const left = months - offset - count;
  const remaining = rate ? payment * -Math.expm1(-left * Math.log1p(rate)) / rate : payment * left;
  return { payment: count * payment, remaining };
}

export const propertyHousehold = inputs => inputs.mode==='couple' && inputs.couple ? inputs.couple.shared : inputs;
export function propertyDebtPlan(inputs, data) {
  const shared={...propertyHousehold(inputs)};
  if (data.properties.length || data.debts.length) shared.propertyDebt=data;
  else delete shared.propertyDebt;
  return inputs.mode==='couple' ? {...inputs,couple:{...inputs.couple,shared}} : shared;
}

const cost=n=>Number.isFinite(n) && n>=0 && n<=1e12;
const rate=n=>Number.isFinite(n) && n>=0 && n<=1;
const date=n=>n===null || (Number.isInteger(n) && n>=2025 && n<=2450);

export function propertyDebtError(data, owner='individual') {
  if (data==null) return null;
  if (!['individual','shared'].includes(owner)) return 'Keep additional properties and debts in household settings.';
  if (!Array.isArray(data.properties) || !Array.isArray(data.debts)) return 'Check the additional property and debt lists.';
  if ((data.budget!=null && !cost(data.budget)) || (data.order!=null && !strategies.includes(data.order))
    || (data.settleMonth!=null && (!Number.isInteger(data.settleMonth) || data.settleMonth<1 || data.settleMonth>6000)))
    return 'Check the extra payment and payoff date.';
  for (const key of ['properties','debts']) {
    const property=key==='properties';
    const names=new Set();
    if (data[key].length>50) return 'Use up to 50 entries in each property or debt list.';
    for (const row of data[key]) {
      if (typeof row?.name!=='string' || !row.name.trim() || row.name.length>80)
        return 'Give each property and debt a name.';
      const name=row.name.trim().toLowerCase();
      if (names.has(name)) return 'Use distinct names in each list.';
      names.add(name);
      if (!date(row.startYear)) return row.name+' needs a valid start year or a blank for an existing item.';
      if (!cost(row.balance) || (!property && !row.balance)) return row.name+' needs a valid loan amount.';
      if (!Number.isInteger(row.months) || row.months<(row.balance ? 1 : 0) || row.months>600 || !rate(row.apr))
        return row.name+' needs a rate between 0% and 100% and up to 600 whole months. Enter at least one month for an outstanding loan.';
      if (!property) {
        const error=loanError(row);
        if(error) return row.name+' · '+error;
        continue;
      }
      if (!cost(row.value) || !row.value || !cost(row.annualCosts) || !cost(row.annualRent))
        return row.name+' needs a positive value and nonnegative costs and rent.';
      if (row.startYear!==null && row.balance>row.value) return row.name+' has a purchase loan above the purchase price.';
      if (!Number.isFinite(row.growth) || row.growth < -1 || row.growth>1 || !rate(row.saleCostRate))
        return row.name+' needs value growth between −100% and 100% and sale charges between 0% and 100%.';
      if (!date(row.saleYear) || (row.startYear!==null && row.saleYear!==null && row.saleYear<=row.startYear))
        return row.name+' needs a sale year after purchase or a blank to keep it.';
    }
  }
  return null;
}

function loanYear(loan,offset,monthsAlive) {
  const months=loan.balance>0 ? Math.max(0,Math.min(monthsAlive,loan.months-offset)) : 0;
  const {payment,remaining}=mortgageYear(loan.balance,loan.apr,loan.months,offset,monthsAlive);
  const opening=offset===0 ? loan.balance : mortgageYear(loan.balance,loan.apr,loan.months,offset,0).remaining;
  const principal=Math.max(0,opening-remaining);
  return {months,payment,remaining,principal,interest:Math.max(0,payment-principal)};
}

// Optional second properties and installment loans only. Cash flows are
// opening-year dollars. Unsold assets and unfinished loans are closing values.
// A purchase takes effect in January, financed amounts are paid to the seller,
// and a January sale settles the outstanding loan before crediting any cash.
export function propertyDebtYear(inputs,year,monthsAlive=12,inflationFactor,startYear,calendar) {
  const plan=propertyHousehold(inputs);
  const data=plan.propertyDebt;
  const start=startYear ?? plan.projectionStartYear;
  const factor=inflationFactor ?? (1+plan.inflation)**(year-start);
  const result={propertyValue:0,mortgageBalance:0,debtBalance:0,annualCosts:0,rent:0,
    sale:0,saleDeficit:0,salePayoff:0,purchaseCash:0,payments:0,principal:0,interest:0,loans:[]};
  if (calendar) Object.assign(calendar,{loans:[],properties:[]});
  function pay(row,elapsed,property,detail) {
    if (!row.balance) return;
    const loan=detail??loanYear(row,elapsed*12,monthsAlive);
    result[property?'mortgageBalance':'debtBalance']+=loan.remaining;
    result.payments+=loan.payment;
    if(isCommitment(row.kind)) result.commitments=(result.commitments||0)+loan.payment;
    result.principal+=loan.principal;
    result.interest+=loan.interest;
    if (loan.months) result.loans.push({months:loan.months,payment:loan.payment,...(detail?{monthly:loan.monthly}:{})});
    if (calendar && loan.months) calendar.loans.push({name:row.name,property});
    if(row.kind==='401(k) loan'){
      const key=row.borrower==='Spouse'?'spouseRepayment':'primaryRepayment';
      result[key]=(result[key]||0)+loan.payment;
    }
  }
  for (const property of data?.properties ?? []) {
    const elapsed=year-(property.startYear ?? start);
    if (elapsed<0 || (property.saleYear!=null && year>property.saleYear)) continue;
    const growth=1+property.growth;
    if (year===property.saleYear) {
      const payoff=loanYear(property,elapsed*12,0).remaining;
      const cash=property.value*growth**elapsed*(1-property.saleCostRate)-payoff;
      result.salePayoff+=payoff;
      result.sale+=Math.max(0,cash);
      result.saleDeficit+=Math.max(0,-cash);
      if (calendar && cash<0) calendar.properties.push({name:property.name,saleDeficit:-cash});
      continue;
    }
    const purchaseCash=year===property.startYear ? property.value-property.balance : 0;
    const annualCosts=property.annualCosts*factor*monthsAlive/12;
    const rent=property.annualRent*factor*monthsAlive/12;
    result.purchaseCash+=purchaseCash;
    result.propertyValue+=property.value*growth**(elapsed+monthsAlive/12);
    result.annualCosts+=annualCosts;
    result.rent+=rent;
    if (calendar) calendar.properties.push({name:property.name,purchaseCash,annualCosts,rent});
    pay(property,elapsed,true);
  }
  if(data?.budget || data?.settleMonth || data?.debts.some(d=>d.kind)){
    for(const row of loanTimeline(data,start)){
      if(row.offset<=(year-start)*12) pay(row.loan,0,false,loanYearDetail(row,year-start,monthsAlive));
    }
  } else for (const debt of data?.debts ?? []) {
    const elapsed=year-(debt.startYear ?? start);
    if (elapsed>=0) pay(debt,elapsed,false);
  }
  result.equity=result.propertyValue-result.mortgageBalance;
  result.net=result.equity-result.debtBalance;
  result.expenses=result.annualCosts+result.payments+result.purchaseCash+result.saleDeficit;
  result.inflows=result.rent+result.sale;
  return result;
}

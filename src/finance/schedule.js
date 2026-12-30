import { firstClaimMonth, HOME_COSTS } from './policy.js';
import { mortgageYear, propertyDebtYear } from './propertyDebt.js';
export { mortgageYear };

// Dollar amounts for events are nominal unless explicitly indexed.
export function annualSchedule(plan, year, start, inflationFactor, monthsAlive = 12, explainCalendar = false) {
  const years = year - start;
  const moved = plan.moveYear > 0 && year >= plan.moveYear;
  const mortgage = mortgageYear(plan.mortgageBalance, plan.mortgageApr || 0, plan.mortgageMonths, years * 12, monthsAlive);
  const care = year >= plan.careYear && year < plan.careYear + plan.careYears
    ? (plan.careCost || 0) * inflationFactor * monthsAlive/12 : 0;
  const oneTime = year === plan.expenseYear && (plan.expenseMonth ?? 1) <= monthsAlive ? plan.expenseAmount || 0 : 0;
  const sold = plan.saleYear > 0 && year >= plan.saleYear;
  const paymentMonths = mortgage.payment ? Math.min(monthsAlive,plan.mortgageMonths-years*12) : 0;
    const payment = sold ? 0 : mortgage.payment;
  const home = sold ? 0 : HOME_COSTS.reduce((sum, key) => sum + (plan[key] || 0), 0) * inflationFactor * monthsAlive/12;
  const schedule = {
    inheritance: 0, // Filled once by the dated inheritance schedule.
    paymentMonths: payment ? paymentMonths : 0,
    oneTime, care, home, payment, monthsAlive, mortgageBalance: sold ? 0 : mortgage.remaining,
    costs: payment + home + care + oneTime,
    proceeds: year === plan.saleYear ? plan.netProceeds || 0 : 0,
    stateRate: moved ? plan.destinationRate || 0 : null,
    healthFactor: plan.healthInflation == null ? inflationFactor : (1 + plan.healthInflation) ** years,
  };
  const rentStart=Math.max(start,plan.rentStartYear??start);
  if(plan.monthlyRent && year>=rentStart && year<=(plan.rentEndYear??Infinity)){
    schedule.rentPaid=plan.monthlyRent*monthsAlive*(1+(plan.rentGrowth??plan.inflation??0))**(year-rentStart);
    schedule.costs+=schedule.rentPaid;
  }
  if (explainCalendar) schedule.calendar={};
  if (plan.propertyDebt?.properties.length || plan.propertyDebt?.debts.length) {
    schedule.additional=propertyDebtYear(plan,year,monthsAlive,inflationFactor,start,schedule.calendar);
    schedule.costs+=schedule.additional.expenses;
  }
  return schedule;
}

export function medicalSchedule(person, age, year, factor, alive = 1) {
  const enrollment = person.medicareStartYear ?? year + 65 - age;
  const switchMonth = year < enrollment ? 13 : year > enrollment ? 1 : person.medicareStartMonth || 1;
  const start = age < person.retirementAge ? 13 : age === person.retirementAge ? person.retirementMonth || 1 : 1;
  const last = Math.round(alive * 12);
  const beforeEnd = Math.min(last, switchMonth - 1);
  const beforeMonths = Math.max(0, beforeEnd - start + 1);
  const afterStart = Math.max(start, switchMonth);
  const afterMonths = Math.max(0, last - afterStart + 1);
  const pre = person.healthcarePre65 * beforeMonths * factor / 12;
  const post = person.healthcarePost65 * afterMonths * factor / 12;
  return { start, beforeEnd, beforeMonths, afterStart, last, pre, post, total: pre + post, factor, year };
}

export function acaCoverage(plan, first, second) {
  const overlap = second
    ? Math.max(0, Math.min(first.beforeEnd, second.beforeEnd) - Math.max(first.start, second.start) + 1) : 0;
  const months = first.beforeMonths + (second?.beforeMonths || 0) - overlap;
  const cap = plan.acaCoverageYear != null && plan.acaCoverageYear !== first.year ? 12 : plan.acaCoverageMonths ?? 12;
  const monthlyPrices = [];
  const share = second ? plan.primaryPremiumShare ?? .5 : 1;
  for (let m=1; m<=12 && monthlyPrices.length<cap; m++) {
    const a = m>=first.start && m<=first.beforeEnd;
    const b = second && m>=second.start && m<=second.beforeEnd;
    if (!a && !b) continue;
    const covered = ((a ? share : 0) + (b ? 1-share : 0)) * first.factor;
    monthlyPrices.push({
      premium: (plan.acaAnnualPremium || 0) * covered,
      benchmark: (plan.acaBenchmarkPremium || 0) * covered,
      cost: (a ? first.pre/first.beforeMonths : 0) + (b ? second.pre/second.beforeMonths : 0),
    });
  }
  return { ...plan, monthlyPrices, acaCoverageMonths: Math.min(cap, months) };
}

export function accountReturns(plan, market, fallback) {
  const rates = {};
  for (const account of ['taxable', 'employer', 'ira', 'roth', 'hsa']) {
    const weight = plan[account + 'StockWeight'];
    if (weight == null || market?.stockRate == null || market?.bondRate == null) {
      rates[account] = fallback;
      continue;
    }
    const gross = weight * market.stockRate + (1 - weight) * market.bondRate;
    rates[account] = (1 + gross) * (1 - (plan.investmentFee || 0)) - 1;
  }
  return rates;
}

// The user supplies the amount already checked for charitable eligibility.
export function charitableGift(person, age, balance, annualAmount, year=2026, inflation=0) {
  const eligible = age > 70 || (age === 70 && (person.ssBirthMonth || 1) <= 6);
  // IRS notices 2024-80, 2025-67 and 2026-66, prior to future-year estimates.
  const limit = year>=2027 ? 1000*Math.round(114*(1+inflation)**(year-2027)) : year===2025 ? 108000 : 111000;
  return eligible ? Math.min(limit, Math.max(0,balance), Math.max(0, annualAmount || 0)) : 0;
}

function spread(values, amount, start = 1, end = 12, trace, key, owner) {
  if (!amount) return;
  if (start > end) return spread(values, amount, 1, 12, trace, key, owner);
  const share = amount / (end - start + 1);
  for (let month = start; month <= end; month++) {
    values[month - 1] += share;
    trace?.[month - 1]?.push({key,owner,amount:share});
  }
}

// Record each allocation in the same pass as the calendar. No second projection
// or rounded subtotals feed the monthly or running amounts.
export function monthlyBudget(row, plan, inputs = plan, explain = false) {
  const incomeByMonth = Array(12).fill(0);
  const earnings = explain ? Array.from({length:12},()=>[]) : null;
  const bills = explain ? Array.from({length:12},()=>[]) : null;
  const earn = (key,owner,amount,start,end)=>spread(incomeByMonth,amount,start,end,earnings,key,owner);
  const owners = row.ownerDetails ? ['primary', 'spouse'] : [null];
  for (const owner of owners) {
    const person = owner ? inputs.couple[owner] : inputs;
    const detail = owner ? row.ownerDetails[owner] : row;
    const age = owner ? row[owner + 'Age'] : row.age;
    const retirement = age === person.retirementAge ? person.retirementMonth || 1 : 1;
    const last = person.deathYear === row.year ? person.deathMonth : 12;
    const claim = age === person.ssAge ? firstClaimMonth(person) : 1;
    const b = detail.benefits;
    if (b?.monthly) {
      b.monthly.forEach((amount,index)=>earn('ssIncome',owner,amount,index+1,index+1));
    } else if (b) {
      earn('ssIncome',owner,b.own,b.ownStart,b.ownEnd);
      earn('ssIncome',owner,Math.max(0,b.spousal-b.withheld),b.spousalStart,b.spousalEnd);
      earn('ssIncome',owner,b.survivor-Math.max(0,b.withheld-b.spousal),b.survivorStart,b.ownEnd);
    } else earn('ssIncome',owner,detail.ss,claim,person.deathYear === row.year ? last - 1 : last);
    earn('salaryIncome',owner,detail.wages,1,retirement > 1 ? Math.min(retirement - 1,last) : last);
    const partTimeEnd = age===person.retirementAge+person.partTimeYears ? (person.retirementMonth || 1)-1 : 12;
    earn('partTimeIncome',owner,detail.retiredPartTime ?? detail.partTime,retirement,Math.min(last, partTimeEnd));
    const pensionStart = age===person.pensionStartAge ? retirement : 1;
    const pensionEnd = Math.min(row.schedule?.monthsAlive ?? 12, person.pensionSurvivorFraction ? 12 : last);
    if (owner && detail.pension > 0 && person.deathYear === row.year && person.pensionSurvivorFraction && last < pensionEnd) {
      const ownerMonths = Math.max(0,last-pensionStart+1);
      const survivorMonths = (pensionEnd-Math.max(last,pensionStart-1))*person.pensionSurvivorFraction;
      const ownerPay = detail.pension*ownerMonths/(ownerMonths+survivorMonths);
      earn('pensionIncome',owner,ownerPay,pensionStart,last);
      earn('pensionIncome',owner,detail.pension-ownerPay,Math.max(last+1,pensionStart),pensionEnd);
    } else earn('pensionIncome',owner,detail.pension,pensionStart,pensionEnd);
  }
  const netIncome = (row.wages || 0) + (row.partTime || 0) + row.ss + row.pension;
  // Align per-person rounded amounts and household payroll deductions.
  earn('household',null,netIncome - incomeByMonth.reduce((total, value) => total + value, 0));
  const event = row.schedule?.oneTime || 0;
  const housing = row.schedule?.payment || 0;
  const expenseByMonth = Array(12).fill(0);
  const spend = (key,amount,start,end,owner)=>spread(expenseByMonth,amount,start,end,bills,key,owner);
  spend('mortgageBalance',housing,1,row.schedule?.paymentMonths);
  spend('expenseAmount',event,plan.expenseMonth || 1,plan.expenseMonth || 1);
  if (row.schedule?.additional) {
    const add=row.schedule.additional;
    earn('rent',null,add.rent,1,row.schedule.monthsAlive);
    spend('property',add.purchaseCash+add.saleDeficit,1,1);
    for (const [index,loan] of add.loans.entries()) {
      if(loan.monthly) loan.monthly.forEach((amount,i)=>spend('loan',amount,i+1,i+1,index));
      else spend('loan',loan.payment,1,loan.months,index);
    }
  }
  const health = row.schedule?.medical ?? [];
  const eligible = health.reduce((sum, part) => sum + part.pre, 0);
  for (const [index,part] of health.entries()) {
    const credit = eligible ? row.acaSubsidy * part.pre / eligible : 0;
    const owner=owners[index];
    spend('healthcarePre65',part.pre - credit,part.start,part.beforeEnd,owner);
    spend('healthcarePost65',part.post,part.afterStart,part.last,owner);
  }
  const recurring = row.spending - expenseByMonth.reduce((sum, value) => sum + value, 0);
  spend('recurring',recurring,1,row.schedule?.monthsAlive ?? 12);
  const monthlyTax = Math.max(0, row.tax - (plan.withholding || 0)) / 4;
  const withheld = Math.min(row.tax, plan.withholding || 0) / 12;
  let running = 0;
  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    const quarterly = [1, 4, 6, 9].includes(month) ? monthlyTax : 0;
    const tax = withheld + quarterly;
    const expenses = expenseByMonth[index];
    const income = incomeByMonth[index];
    const need = expenses + tax - income;
    running += need;
    const result = { month, tax, expenses, income, need, running };
    if (explain) result.sources={income:earnings[index],bills:bills[index],withheld,quarterly};
    return result;
  });
}

// Dollar amounts for events are nominal unless explicitly indexed.
export function mortgageYear(balance, apr, months, offset) {
  if (!(balance > 0 && months > 0) || offset >= months) return { payment: 0, remaining: 0 };
  const rate = apr / 12;
  const payment = rate ? balance * rate / -Math.expm1(-months * Math.log1p(rate)) : balance / months;
  const count = Math.min(12, months - offset);
  const left = months - offset - count;
  const remaining = rate ? payment * -Math.expm1(-left * Math.log1p(rate)) / rate : payment * left;
  return { payment: count * payment, remaining };
}

export function annualSchedule(plan, year, start, inflationFactor) {
  const years = year - start;
  const moved = plan.moveYear > 0 && year >= plan.moveYear;
  const mortgage = mortgageYear(plan.mortgageBalance, plan.mortgageApr || 0, plan.mortgageMonths, years * 12);
  const care = year >= plan.careYear && year < plan.careYear + plan.careYears
    ? (plan.careCost || 0) * inflationFactor : 0;
  const oneTime = year === plan.expenseYear ? plan.expenseAmount || 0 : 0;
  const sold = plan.saleYear > 0 && year >= plan.saleYear;
  const payment = sold ? 0 : mortgage.payment;
  return {
    inheritance: plan.includeInheritance !== false && year === plan.inheritanceYear
      && Number.isFinite(plan.inheritanceAmount) ? Math.max(0, plan.inheritanceAmount) : 0,
    paymentMonths: payment ? Math.min(12, plan.mortgageMonths - years * 12) : 0,
    oneTime, care, payment, mortgageBalance: sold ? 0 : mortgage.remaining,
    costs: payment + care + oneTime,
    proceeds: year === plan.saleYear ? plan.netProceeds || 0 : 0,
    stateRate: moved ? plan.destinationRate || 0 : null,
    healthFactor: plan.healthInflation == null ? inflationFactor : (1 + plan.healthInflation) ** years,
  };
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
  return { start, beforeEnd, beforeMonths, afterStart, last, pre, post, total: pre + post };
}

export function acaCoverage(plan, first, second) {
  const overlap = second
    ? Math.max(0, Math.min(first.beforeEnd, second.beforeEnd) - Math.max(first.start, second.start) + 1) : 0;
  const months = first.beforeMonths + (second?.beforeMonths || 0) - overlap;
  return { ...plan, acaCoverageMonths: Math.min(plan.acaCoverageMonths ?? 12, months) };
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
export function charitableGift(person, age, balance, annualAmount) {
  const eligible = age > 70 || (age === 70 && (person.ssBirthMonth || 1) <= 6);
  // Use the 2026 limit conservatively in projections (IRS Notice 2025-67).
  return eligible ? Math.min(111000, balance, Math.max(0, annualAmount || 0)) : 0;
}

function spread(values, amount, start = 1, end = 12) {
  if (!amount) return;
  if (start > end) return spread(values, amount);
  for (let month = start; month <= end; month++) values[month - 1] += amount / (end - start + 1);
}

export function monthlyBudget(row, plan, inputs = plan) {
  const incomeByMonth = Array(12).fill(0);
  const owners = row.ownerDetails ? ['primary', 'spouse'] : [null];
  for (const owner of owners) {
    const person = owner ? inputs.couple[owner] : inputs;
    const detail = owner ? row.ownerDetails[owner] : row;
    const age = owner ? row[owner + 'Age'] : row.age;
    const retirement = age === person.retirementAge ? person.retirementMonth || 1 : 1;
    const last = person.deathYear === row.year ? person.deathMonth : 12;
    const claim = age === person.ssAge ? Math.max(person.ssClaimMonth || 1, age === 62 ? person.ssBirthMonth || 1 : 1) : 1;
    spread(incomeByMonth, detail.ss, claim, person.deathYear === row.year ? last - 1 : last);
    spread(incomeByMonth, detail.wages, 1, retirement > 1 ? retirement - 1 : last);
    spread(incomeByMonth, detail.retiredPartTime ?? detail.partTime, retirement, last);
    spread(incomeByMonth, detail.pension);
  }
  const netIncome = (row.wages || 0) + (row.partTime || 0) + row.ss + row.pension;
  // Align per-person rounded amounts and household payroll deductions.
  spread(incomeByMonth, netIncome - incomeByMonth.reduce((total, value) => total + value, 0));
  const event = row.schedule?.oneTime || 0;
  const housing = row.schedule?.payment || 0;
  const expenseByMonth = Array(12).fill(0);
  spread(expenseByMonth, housing, 1, row.schedule?.paymentMonths);
  spread(expenseByMonth, event, plan.expenseMonth || 1, plan.expenseMonth || 1);
  const health = row.schedule?.medical ?? [];
  const eligible = health.reduce((sum, part) => sum + part.pre, 0);
  for (const part of health) {
    const credit = eligible ? row.acaSubsidy * part.pre / eligible : 0;
    spread(expenseByMonth, part.pre - credit, part.start, part.beforeEnd);
    spread(expenseByMonth, part.post, part.afterStart, part.last);
  }
  const recurring = row.spending - expenseByMonth.reduce((sum, value) => sum + value, 0);
  spread(expenseByMonth, recurring);
  const monthlyTax = Math.max(0, row.tax - (plan.withholding || 0)) / 4;
  const withheld = Math.min(row.tax, plan.withholding || 0) / 12;
  let running = 0;
  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    const tax = withheld + ([1, 4, 6, 9].includes(month) ? monthlyTax : 0);
    const expenses = expenseByMonth[index];
    const income = incomeByMonth[index];
    const need = expenses + tax - income;
    running += need;
    return { month, tax, expenses, income, need, running };
  });
}

// Calendar-year flows use opening prices (year-end balances have a different basis).
// Keep the engine's solved totals intact even when reported components are rounded.
export function costRows(yearlyData, inflation, real) {
  const start = yearlyData[0]?.year;
  return yearlyData.map(row => {
    const factor = real ? (1 + inflation) ** (row.year - start) : 1;
    const amount = value => (value ?? 0) / factor;
    const coverage = row.schedule?.medical ?? [];
    const premium = key => amount(coverage.reduce((sum, person) => sum + person[key], 0));
    const retired = row.phase !== 'accumulation';
    const tax = amount(row.fullYearTax ?? row.tax);
    const payroll = amount(row.ficaTax);
    const medical = amount(row.medicalCost);
    const care = amount(row.schedule?.care);
    return {
      year:row.year, age:row.age, spouseAge:row.spouseAge, retired,
      tax, payroll, combinedTax:tax + payroll,
      // Before retirement the components exclude salary-only tax. The chart
      // uses the full amount, with the detailed split restricted to retirement.
      ordinary:amount(row.federalOrdinary), gains:amount(row.federalGains),
      investment:amount(row.investmentTax), state:amount(row.stateTax),
      penalties:amount(row.earlyPenalty) + amount(row.recaptureTax),
      conversion:amount(row.conversion), taxableBenefits:amount(row.taxableSs),
      rmd:amount(row.rmdAmount), inheritedRmd:amount(row.inheritedRmdAmount), magi:amount(row.magi),
      pre:premium('pre'), post:premium('post'), medical, care, combinedCare:medical + care,
      subsidy:amount(row.acaSubsidy), surcharge:amount(row.irmaaSurcharge),
      qualified:amount(Math.max(0, (row.hsaWithdrawal ?? 0) - (row.taxableHsaWithdrawal ?? 0))),
    };
  });
}

export function periodRows(rows, period) {
  const first = rows.find(row=>row.retired)?.year;
  switch (period) {
    case 'working': return rows.filter(row=>!row.retired);
    case 'retirement': return rows.filter(row=>row.retired);
    case 'decade': return rows.filter(row=>row.retired && row.year < first + 10);
    default: return rows;
  }
}

// Keep zero series in the legend and breakdown, without drawing several
// indistinguishable lines along the axis. A zero total can hide offsetting values.
export function costSeries(rows, fields, focus) {
  const series = fields.map(([key,label],index)=>({
    key, label, index, hasAmount:rows.some(row=>row[key]!==0)
  }));
  const single = series.find(item=>item.key===focus);
  const visible = single ? [single] : series;
  return {series, visible, empty:visible.every(item=>!item.hasAmount)};
}

export function costSummary(rows, totalKey) {
  const totals = {};
  let peak = null;
  for (const row of rows) {
    if (row[totalKey] > (peak?.[totalKey] ?? 0)) peak = row;
    for (const [key,value] of Object.entries(row)) {
      if (!['year','age','spouseAge','retired'].includes(key)) totals[key] = (totals[key] ?? 0) + value;
    }
  }
  return {totals,peak};
}

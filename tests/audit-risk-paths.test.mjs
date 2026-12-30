import test from 'node:test';
import assert from 'node:assert/strict';
import { zero, couple } from './fixtures.mjs';
import { runMonteCarlo, simulatePlan } from '../src/finance/engine.js';
import { marketGenerator } from '../src/finance/risk.js';
import { pairedMarkets } from '../src/finance/pairedMarkets.js';
import { compareRoth } from '../src/finance/rothOptimizer.js';
import { exploreRoth, rankRoth } from '../src/ui/rothAnalysis.js';

// Rebuild from external source tables only. See docs/audit/risk-followup.md.
// Per $100,000 rebalanced to 60% stocks / 40% Treasuries each year, 1928–2025.
const blended = [
  26622, -3300, -13256, -27328, -1668, 30732, 2470, 29832, 21172, -20652,
  19252, 1104, -4242, -8470, 12418, 16032, 12450, 23012, -3806, 3488,
  4200, 12844, 18658, 14088, 11798, 930, 32852, 19024, 3560, -3556,
  25392, 6176, 4860, 16808, -3010, 14238, 11344, 7728, -4818, 13648,
  7794, -6948, 8836, 12448, 12384, -7122, -14744, 23644, 20690, -3672,
  3594, 11380, 17848, 460, 25376, 14684, 9182, 29028, 20806, 1502,
  13212, 25964, 660, 24138, 8238, 11666, -2418, 31712, 14180, 23836,
  22972, 9234, 1246, -4882, -7134, 17168, 8240, 4046, 10150, 7372,
  -13890, 11116, 12276, 7676, 10722, 15650, 12412, 1340, 7338, 14086,
  -2546, 22582, 15344, 15314, -17956, 17188, 14272, 13788,
];
// BLS all-items CPI-U, December 1927–2025, in thousandths of an index point.
const prices = [
  17300, 17100, 17200, 16100, 14600, 13100, 13200, 13400, 13800, 14000,
  14400, 14000, 14000, 14100, 15500, 16900, 17400, 17800, 18200, 21500,
  23400, 24100, 23600, 25000, 26500, 26700, 26900, 26700, 26800, 27600,
  28400, 28900, 29400, 29800, 30000, 30400, 30900, 31200, 31800, 32900,
  33900, 35500, 37700, 39800, 41100, 42500, 46200, 51900, 55500, 58200,
  62100, 67700, 76700, 86300, 94000, 97600, 101300, 105300, 109300, 110500,
  115400, 120500, 126100, 133800, 137900, 141900, 145800, 149700, 153500, 158600,
  161300, 163900, 168300, 174000, 176700, 180900, 184300, 190300, 196800, 201800,
  210036, 210228, 215949, 219179, 225672, 229601, 233049, 234812, 236525, 241432,
  246524, 251233, 256974, 260474, 278802, 296797, 306746, 315605, 324054,
];
const neutral = { ...zero, flexibleSpending:false, investmentFee:0 };
const near = (value, expected, tolerance=1e-10) => assert.ok(
  Number.isFinite(value) && Math.abs(value - expected) <= tolerance,
  `expected ${expected} ± ${tolerance}, received ${value}`);

test('RISK-14 every historical start, all annual closes and every full 30-year withdrawal window', () => {
  function replay(start, duration, age, spending) {
    const result = runMonteCarlo({ ...neutral, currentAge:age, retirementAge:age,
      planThroughAge:age + duration - 1, balanceRoth:1000000, rothBasis:1000000,
      baseExpenses:spending }, 1, {episode:1928 + start, stockWeight:.6, fullHistory:true});
    let balance = 1000000, firstGap = null, earlyWithdrawals = 0;
    const closes = [];
    for (let year = start; year < start + duration; year++) {
      const bill = Math.round(spending * prices[year] / prices[start]);
      const currentAge = age + year - start;
      if (currentAge < 60) earlyWithdrawals += bill;
      if (bill - balance > 1.5 && firstGap == null) firstGap = currentAge;
      balance = Math.max(0, balance - bill) * (100000 + blended[year]) / 100000;
      closes.push(Math.round(balance));
    }
    assert.ok(earlyWithdrawals <= 1000000);
    assert.equal(result.invalidRunCount, 0);
    assert.deepEqual(result.percentiles.map(row => row.p50), closes, String(1928 + start));
    assert.equal(result.medianFirstGap, firstGap);
    assert.equal(result.successRate, Number(firstGap == null));
    near(result.realMedianEnd, closes.at(-1) * prices[start] / prices[start+duration], .005);
    return firstGap == null;
  }
  // Each prefix of a full path is a complete historical window, including
  // the first and last one-year records. No forced payouts from a Roth IRA.
  for (let i = 0; i < 98; i++) replay(i, 98-i, 28, 10000);
  const periods = Array.from({ length:69 }, (_, i) => replay(i, 30, 60, 50000));
  assert.equal(periods.filter(Boolean).length, 50);
});

// Generate independent variates with arbitrary-precision integer recurrence.
// A sine shifted by one quarter turn gives the required angular component.
function variates(seed) {
  let state = BigInt(seed);
  function fraction() {
    state = (1664525n * state + 1013904223n) % (2n ** 32n);
    return (Number(state) + .5) / 2 ** 32;
  }
  function z() {
    return Math.sqrt(-2 * Math.log1p(-fraction())) * Math.sin(2 * Math.PI * (fraction() + .25));
  }
  return { fraction, z };
}

test('RISK-15 correlated assets, variable prices, longevity and heavy tails across 64 household paths', () => {
  const p = { ...neutral, baseExpenses:19000, balanceRoth:100000, planThroughAge:63,
    cashReturn:.01, inflation:.025, portfolioVolatility:.15 };
  for (const fatTails of [false, true]) {
    const settings = { seed:42, assets:true, stockWeight:.6, stockMean:.08, bondMean:.04,
      stockVol:.25, bondVol:.12, cashVol:.02, inflationVol:.035, correlation:-.6, extraYears:3,
      legacy:5000, fatTails };
    const { fraction, z } = variates(42);
    const actualDraw = marketGenerator(p, settings, 0);
    const nominal = [], real = [], ages = Array.from({length:7}, () => []);
    let funded = 0, legacies = 0;
    for (let i = 0; i < 64; i++) {
      const years = 4 + Math.floor(fraction() * 4);
      const actual = actualDraw(4);
      assert.equal(actual.extension, years - 4);
      let price = 1, money = 100000, paid = true;
      for (let t = 0; t < years; t++) {
        const stock = z();
        const scale = fatTails ? Math.sqrt(3) / Math.hypot(z(), z(), z(), z(), z()) : 1;
        const auxiliary = z();
        const bond = -.6 * stock + .8 * auxiliary;
        const cpi = .15 * stock - .2 * auxiliary + Math.sqrt(15) / 4 * z();
        const cash = .5 * cpi + Math.sqrt(3) / 2 * z();
        const equities = Math.max(-1, .08 + .25 * stock * scale);
        const bonds = Math.max(-1, .04 + .12 * bond * scale);
        const row = actual.marketPath[t];
        near(row.inflationFactor, price);
        near(row.cashRate, Math.max(0, .01 + .02 * cash));
        near(row.stockRate, equities);
        near(row.bondRate, bonds);
        const bill = Math.round(19000 * price);
        if (bill - money > 1.5) paid = false;
        money = Math.max(0, money - bill) * (1 + (3 * equities + 2 * bonds) / 5);
        ages[t].push(Math.round(money));
        price *= 1.025 + .035 * cpi;
      }
      near(actual.deflator, price);
      nominal.push(Math.round(money));
      real.push(Math.round(money) / price);
      funded += Number(paid);
      legacies += Number(paid && real.at(-1) >= 5000);
    }
    const median = a => a.sort((a,b) => a-b)[Math.floor(a.length / 2)];
    const family = { mode:'couple', couple:couple(p, {planThroughAge:63}, p) };
    for (const plan of [p, family]) {
      const result = runMonteCarlo(plan, 64, settings);
      assert.equal(result.invalidRunCount, 0);
      assert.equal(result.successRate, funded / 64);
      assert.equal(result.legacyRate, legacies / 64);
      assert.equal(result.finalP50, median(nominal));
      near(result.realMedianEnd, median(real), .005);
      assert.deepEqual(result.percentiles.map(r => [r.sampleCount, r.p50]),
        ages.map(a => [a.length, median(a)]));
    }
  }
  // An independently chosen first draw at the far negative tail crosses the
  // 100% loss floor. Perfectly opposed assets must still gain on the bond leg.
  const {fraction, z} = variates(14197);
  fraction();
  const shock = z() * Math.sqrt(3) / Math.hypot(z(), z(), z(), z(), z());
  near(shock, -10.193556171702552);
  for (const correlation of [-1, 1]) {
    const settings = {seed:14197, assets:true, matchPlan:true, fatTails:true, correlation,
      stockWeight:.6, stockMean:.08, bondMean:.04, stockVol:.25, bondVol:.12, inflationVol:0, cashVol:0};
    const {marketPath:[row]} = marketGenerator({ ...p, postReturn:.05 }, settings, 0)(1);
    const scaledShock = shock * .15 / (.15 + .048 * correlation);
    const bonds = Math.max(-1, .026 + .12 * correlation * scaledShock);
    assert.equal(row.stockRate, -1);
    near(row.bondRate, bonds);
    near(row.returnRate, -.6 + .4 * bonds);
  }
});

test('RISK-16 paired markets align shared calendar years while keeping each plan’s fee and horizon', () => {
  const source = { ...neutral, planThroughAge:63, balanceRoth:100000, baseExpenses:26000,
    postReturn:.06, portfolioVolatility:.25 };
  const other = { ...source, projectionStartYear:2027, planThroughAge:62, balanceRoth:81000,
    investmentFee:.01, portfolioVolatility:.03, postReturn:0 };
  const actual = pairedMarkets([source, other], 0, 50, 11);
  const {fraction, z} = variates(11);
  const funded = [0,0];
  for (let i = 0; i < 50; i++) {
    fraction();
    const factors = Array.from({length:4}, () => Math.max(0, 1.06 + .25 * z()));
    for (const k of [0,1]) {
      let portfolio = k ? 81000 : 100000;
      for (const factor of factors.slice(k)) portfolio = (portfolio - 26000) * factor * (k ? .99 : 1);
      if (portfolio >= 0) funded[k]++;
    }
  }
  assert.deepEqual(actual.map(r => r.unresolved), [0,0]);
  assert.deepEqual(actual.map(r => r.funded), funded);
});

// Fully taxable IRA conversions are this couple's only income. Both spouses
// are under 65 in 2026 and 2027. No state tax, other deductions or credits.
function jointTax(income, t) {
  const taxable = Math.max(0, income - [32200, 33200][t]);
  const first = [24800, 25600][t];
  assert.ok(taxable <= [100800, 104050][t]);
  return (10 * Math.min(first, taxable) + 12 * Math.max(0, taxable - first)) / 100;
}

test('RISK-17 enumerate all 81 two-owner schedules and independently rank taxes, cash and terminal wealth', () => {
  const family = { mode:'couple', couple:couple(
    {balanceTradIra:60000, planThroughAge:61},
    {balanceTradIra:60000, currentAge:62, retirementAge:62, planThroughAge:63},
    {balanceCash:30000, baseExpenses:10000, moveYear:2026, destinationRate:0}) };
  const before = structuredClone(family);
  const choices = [], expected = [];
  // Each owner chooses $0, $15k or $30k independently in each of two years.
  for (let index = 0; index < 81; index++) {
    const [a,b,c,d] = [1,3,9,27].map(power => Math.floor(index / power) % 3 * 15000);
    const custom = {primary:{60:a, 61:b}, spouse:{62:c, 63:d}};
    const options = exploreRoth(family, {custom});
    const choice = options.at(-1);
    assert.equal(choice.name, 'Custom schedule');
    const actual = simulatePlan({ ...family, couple:{ ...family.couple,
      primary:{ ...family.couple.primary, rothSchedule:{amounts:custom.primary} },
      spouse:{ ...family.couple.spouse, rothSchedule:{amounts:custom.spouse} },
    } });
    let balance = 30000, moved = 0, paid = 0;
    for (const t of [0,1]) {
      const primary = [a,b][t], spouse = [c,d][t];
      const tax = jointTax(primary + spouse, t);
      moved += primary + spouse;
      paid += tax;
      balance -= 10000 + tax;
      const row = actual.yearlyData[t], series = choice.series[t];
      assert.deepEqual([row.year, row.cash, row.roth, row.tradIra, row.tax, row.unmetCashFlow],
        [2026+t, balance, moved, 120000-moved, tax, 0]);
      assert.deepEqual([series.primary, series.spouse, series.tax, series.roth, series.deferred],
        [primary, spouse, tax, moved, 120000-moved]);
      near(series.wealth, balance + moved + .78 * (120000 - moved));
    }
    assert.equal(choice.valid, true);
    assert.deepEqual(choice.issues, []);
    const wealth = 130000 - paid - (120000 - moved) * .22;
    near(choice.wealth, wealth);
    assert.equal(choice.tax, paid);
    // The generated household schedules empty both $60k accounts in year 1.
    // The $25k owner-only schedules have zero tax, leaving $70k deferred.
    const autoWealth = 130000 - jointTax(120000, 0);
    const ownerWealth = 130000 - 70000 * .22;
    near(rankRoth(options, 'wealth').wealth, Math.max(autoWealth, wealth));
    near(rankRoth(options, 'tax').wealth, Math.max(ownerWealth, paid === 0 ? wealth : 0));
    choices.push(choice);
    expected.push({wealth, tax:paid});
  }
  const richest = Math.max(...expected.map(r => r.wealth));
  const taxFree = Math.max(...expected.filter(r => !r.tax).map(r => r.wealth));
  assert.equal(choices.length, 81);
  assert.equal(richest, 124456);
  assert.equal(rankRoth(choices, 'wealth').wealth, richest);
  assert.equal(rankRoth(choices, 'tax').wealth, taxFree);
  assert.deepEqual(family, before);
});

test('RISK-18 Roth lifetime tax counts the working year once, including when no IRA is available', () => {
  const plan = { ...neutral, retirementAge:61, planThroughAge:61, salaryIncome:100000,
    balanceCash:100000, baseExpenses:5000, moveYear:2026, destinationRate:0, filingStatus:'single' };
  const tax = 1240 + 38000 * .12 + (100000 - 16100 - 50400) * .22;
  for (const choice of compareRoth(plan).choices) near(choice.taxes, tax);
  for (const choice of exploreRoth(plan)) near(choice.tax, tax);
  assert.equal(compareRoth({ ...plan, salaryIncome:0 }).choices[0].taxes, 0);
});

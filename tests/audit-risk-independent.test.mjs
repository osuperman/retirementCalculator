import test from 'node:test';
import assert from 'node:assert/strict';
import { zero, couple } from './fixtures.mjs';
import { diagnoseSuccessRate, runMonteCarlo, simulatePlan, spendingSearch } from '../src/finance/engine.js';
import { historicalInflation, historicalStarts, marketGenerator } from '../src/finance/risk.js';
import { fundingBounds } from '../src/finance/fundingStatus.js';
import { pairedMarkets } from '../src/finance/pairedMarkets.js';
import { searchDecisions } from '../src/finance/decisionSearch.js';
import { afterTaxWealth } from '../src/finance/accountRules.js';
import { compareRoth } from '../src/finance/rothOptimizer.js';
import { exploreRoth, rankRoth } from '../src/ui/rothAnalysis.js';
import { comparePlans } from '../src/ui/planning.js';

// Inputs only. Expected figures below come from independent arithmetic and the
// external data identified in docs/audit/risk.md. Never refresh from app output.
const fixed = { ...zero, flexibleSpending:false, portfolioVolatility:0, investmentFee:0 };
const twoYears = { ...fixed, planThroughAge:61, balanceRoth:100000, baseExpenses:10000 };
function near(actual, expected, tolerance = 1e-9) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    `expected ${expected} ± ${tolerance}, received ${actual}`);
}

test('RISK-01 published history retains all three return series and December price changes', () => {
  const available = historicalStarts(1);
  assert.deepEqual(available, Array.from({ length:98 }, (_, i) => 1928 + i));
  assert.deepEqual(historicalStarts(30), available.slice(0, 69));
  const { marketPath } = marketGenerator(fixed, { episode:1928, fullHistory:true, seed:21 }, 0)(98);
  const totals = [0, 0, 0, 0];
  for (const [i, row] of marketPath.entries()) {
    const values = [row.stockRate, row.bondRate, row.cashRate, historicalInflation(1928 + i)];
    values.forEach((v, j) => { totals[j] += (i + 1) * Math.round(v * (j === 3 ? 1e9 : 1e4)); });
  }
  // Weighted control totals from the NYU table and BLS CPIAUCNS series.
  assert.deepEqual(totals, [6079680, 2561160, 1806653, 166743875960]);
});

test('RISK-02 2008–09 replay rebalances 60/40 and uses opening prices for expenses', () => {
  const r = runMonteCarlo(twoYears, 1, { episode:2008, stockWeight:.6, fullHistory:true });
  // 2008 blended return = -13.89%. 2009 = +11.116%.
  const close = Math.round((77499 - 10000 * 210.228 / 210.036) * 1.11116);
  assert.deepEqual(r.percentiles.map(x => x.p50), [77499, close]);
  assert.equal(r.finalP50, 74992);
  near(r.realMedianEnd, 74992 * 210.036 / 215.949);
});

test('RISK-03 reversing two offsetting returns matters only with intervening cash flow', () => {
  const end = (plan, yearlyReturns) => simulatePlan(plan, { yearlyReturns }).yearlyData.at(-1).total;
  for (const [rates, expected] of [[[-.2, .25], 77500], [[.25, -.2], 82000]]) {
    assert.equal(end(twoYears, rates), expected);
    assert.equal(end({ ...twoYears, baseExpenses:0 }, rates), 100000);
  }
});

test('RISK-04 independently invert the 95% binomial score test and bound unfinished runs', () => {
  for (const hits of [0, 1, 38, 50, 99, 100]) {
    const [lo, hi] = fundingBounds(hits, 0, 100).sampling;
    assert.ok(lo >= 0 && lo <= hits / 100 && hi >= hits / 100 && hi <= 1);
    for (const p of [lo, hi]) near((hits - 100 * p) ** 2, 3.841458820694 * 100 * p * (1 - p), 1e-8);
  }
  assert.deepEqual(fundingBounds(27, 3, 40), { lower:.675, upper:.75, sampling:null });
  const blocked = runMonteCarlo({ ...twoYears, healthcarePre65:1000,
    useAcaSubsidyEstimate:true, acaEligible:false }, 4);
  assert.equal(blocked.invalidRunCount, 4);
  assert.equal(blocked.successRate, null);
  assert.equal(blocked.realMedianEnd, null);
  assert.deepEqual(blocked.bounds, { lower:0, upper:1, sampling:null });
});

test('RISK-05 a fixed budget misses by $2,000, while one 10% cut leaves $3,100', () => {
  const p = { ...fixed, planThroughAge:61, balanceCash:100000, baseExpenses:51000,
    flexibleTriggerRate:.1, flexibleCutRate:.1 };
  for (const joint of [false, true]) {
    const scenario = flexibleSpending => {
      const budget = { ...p, flexibleSpending };
      return joint ? { mode:'couple', couple:couple(p, p, budget) } : budget;
    };
    const failure = runMonteCarlo(scenario(false), 7);
    assert.deepEqual([failure.successRate, failure.avgFailureGap, failure.avgFailureYears,
      failure.medianFirstGap], [0, 2000, 1, 61]);
    const success = runMonteCarlo(scenario(true), 7, { legacy:3101 });
    assert.deepEqual([success.successRate, success.legacyRate, success.cutCount,
      success.avgCutDollars, success.avgCutYears, success.finalP50], [1, 0, 7, 5100, 1, 3100]);
  }
  const results = pairedMarkets([p, { ...p, planThroughAge:60 }], 0, 7);
  assert.deepEqual(results.map(row => row.funded), [0, 7]);
});

test('RISK-06 budget ceiling and smallest monthly reduction reconcile with a three-year cash ledger', () => {
  const p = { ...fixed, planThroughAge:62, balanceCash:27900, baseExpenses:11000 };
  const result = spendingSearch(p, 11000);
  assert.equal(result.status, 'grid');
  assert.equal(result.amount, 9000); // 9300 per year, rounded down to the nearest 500.
  const search = searchDecisions(p, { cut:300, goal:300 });
  assert.equal(search.tested, 7);
  assert.equal(search.invalid, 0);
  assert.equal(search.choices[0].cut, 150); // (33000 + 300 - 27900) / 36
  for (const row of search.choices) {
    const net = 27900 - 33000 + 36 * row.cut;
    assert.equal(row.ending, Math.max(0, net));
    assert.equal(row.unpaid, Math.max(0, -net));
    assert.equal(row.meets, net >= 300);
  }
});

test('RISK-07 modeled exit tax excludes unrecovered basis and discounts closing wealth twice', () => {
  const end = { year:2027, total:220000, k401:40000, tradIra:60000,
    iraBasis:10000, inherited:100000, inheritedBasisEnd:70000 };
  near(afterTaxWealth(end, 22, .03, 2026), 193600 / 1.0609);
  near(afterTaxWealth({ ...end, inheritedBasisEnd:130000 }, 22, .03, 2026), 200200 / 1.0609);
});

test('RISK-08 no spending categories within the plan cannot support a positive annual limit',
  () => {
    const p = { ...fixed, planThroughAge:61, balanceCash:2400, healthcarePre65:1200,
      baseExpenses:12000, lifestyleBudget:{ enabled:true, level:'desired', simpleAnnual:12000,
        items:[{ label:'Groceries', essential:1000, desired:1000, from:62 }], phases:[] } };
    const result = spendingSearch(p);
    assert.ok(result.amount == null || result.amount === 0, JSON.stringify(result));
    const testBudget = (from, amount, percent) => ({ ...p, balanceCash:4400, lifestyleBudget:{
      ...p.lifestyleBudget, items:[{ label:'Groceries', essential:amount, desired:amount, from }],
      phases:[{ age:60, percent, label:'Initial' }] } });
    for (const [from, amount, percent, expected] of [
      [62, 1000, 100, null], [60, 0, 100, null], [60, 1000, 0, null],
      [60, 1000, 100, 1000], [61, 1000, 100, 2000],
    ]) {
      const candidate = testBudget(from, amount, percent);
      const family = { mode:'couple', couple:couple({planThroughAge:61,healthcarePre65:1200},
        {planThroughAge:61},candidate) };
      for (const plan of [candidate, family]) assert.equal(spendingSearch(plan, 3000).amount, expected);
    }
  });

test('RISK-09 equality at a $100,000 real goal counts as success in both searches',
  () => {
    const check = balanceCash => {
      const p = { ...fixed, balanceCash, inflation:.1 };
      return [runMonteCarlo(p, 3, { legacy:100000 }).legacyRate,
        searchDecisions(p, { goal:100000 }).baseline.meets];
    };
    assert.deepEqual([check(109999), check(110000), check(110001)], [[0, false], [1, true], [1, true]]);
    for (const balanceCash of [109999, 110000, 110001]) {
      const [first] = comparePlans({ ...fixed, balanceCash, inflation:.1 }, { kind:'cash', legacy:100000 });
      assert.equal(first.meetsGoal, balanceCash >= 110000);
    }
  });

test('RISK-10 Roth rankings must reject an accumulated shortfall over the planner tolerance',
  () => {
    const p = { ...fixed, planThroughAge:61, pensionIncome:4999, pensionStartAge:60, baseExpenses:5000 };
    const projection = simulatePlan(p);
    assert.equal(projection.summary.totalUnmetCashFlow, 2);
    assert.equal(projection.summary.depleted, true);
    assert.deepEqual([compareRoth(p).best?.name, rankRoth(exploreRoth(p), 'wealth')?.name],
      [undefined, undefined]);
    const pair = { mode:'couple', couple:couple(p, { planThroughAge:61 }, {baseExpenses:5000}) };
    assert.equal(rankRoth(exploreRoth(pair), 'wealth'), undefined);
    const funded = { ...p, pensionIncome:5000 };
    assert.ok(compareRoth(funded).best);
    assert.ok(rankRoth(exploreRoth(funded), 'wealth'));
  });

test('RISK-11 a zero benefit cannot be credited with supporting a retirement',
  () => {
    const p = { ...fixed, planThroughAge:70, ssAge:67, ssIncome:0, balanceCash:120000, baseExpenses:10000 };
    const r = simulatePlan(p);
    assert.equal(r.yearlyData.reduce((sum, row) => sum + row.ss, 0), 0);
    const diagnosis = diagnoseSuccessRate(p, r, runMonteCarlo(p, 3));
    assert.deepEqual(diagnosis.factors.filter(f => f.impact === 'positive' && /Social Security/.test(f.title)), []);
    const paid = { ...p, ssIncome:3000 };
    const withBenefit = diagnoseSuccessRate(paid, simulatePlan(paid), runMonteCarlo(paid, 3));
    assert.ok(withBenefit.factors.some(f => f.impact === 'positive' && /Social Security/.test(f.title)));
    const retired = { ...paid, currentAge:75, planThroughAge:77 };
    const ongoing = diagnoseSuccessRate(retired, simulatePlan(retired), runMonteCarlo(retired, 3));
    assert.ok(ongoing.factors.some(f => f.impact === 'positive' && /Social Security/.test(f.title)));
  });

test('RISK-12 the last annual net balance reconciles to the final amount when debt remains',
  () => {
    const r = runMonteCarlo({ ...fixed, creditCardDebt:10000, creditCardApr:.15 }, 4);
    assert.equal(r.avgFailureGap, 11500);
    assert.equal(r.finalP50, -11500);
    assert.equal(r.percentiles[0].p50, -11500);
    const noDebt = runMonteCarlo({ ...fixed, balanceCash:5000 }, 4);
    assert.equal(noDebt.percentiles[0].p50, 5000);
  });

test('RISK-13 independent seeded one-year draws recover nominal percentiles and legacy counts', () => {
  // Arbitrary-precision modular arithmetic and a phase-shifted sine transform.
  // The first uniform per path selects an extension, always zero here.
  let state = 721n;
  const next = () => {
    state = (1664525n * state + 1013904223n) % (2n ** 32n);
    return (Number(state) + .5) / 2 ** 32;
  };
  const closes = Array.from({ length:101 }, () => {
    next();
    const shock = Math.sqrt(-2 * Math.log1p(-next())) * Math.sin(2 * Math.PI * (next() + .25));
    return Math.round(Math.max(0, 105000 + 12000 * shock));
  }).sort((a, b) => a - b);
  const actual = runMonteCarlo({ ...fixed, balanceRoth:100000, postReturn:.05, portfolioVolatility:.12 },
    101, { seed:721, legacy:100000 });
  assert.deepEqual([actual.finalP10, actual.finalP50, actual.finalP90], [closes[10], closes[50], closes[90]]);
  assert.equal(actual.legacyRate, closes.filter(v => v >= 100000).length / 101);
});

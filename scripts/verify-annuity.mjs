// Verify the 324-plan annuity grid from the unified audit, using annual cash
// flows to reconstruct cost recovery independently of the engine's basis ledger.
import assert from 'node:assert/strict';
import { zero } from '../tests/fixtures.mjs';
import { compareRoth } from '../src/finance/rothOptimizer.js';

const report = { plans: 0, eligible: 0, strategies: 0, maxDifference: 0, changedWinners: 0 };
function oldValue(choice) {
  const end = choice.rows.at(-1);
  return end.total - .22 * (end.k401 + end.tradIra + end.inherited);
}

function check(inputs) {
  report.plans++;
  const result = compareRoth(inputs, 22, false);
  if (result.best) report.eligible++;
  const oldWinner = result.choices.filter(choice => !choice.issues.length)
    .sort((a,b) => oldValue(b) - oldValue(a))[0];
  if (oldWinner?.name !== result.best?.name) report.changedWinners++;
  for (const choice of result.choices) {
    report.strategies++;
    let opening = inputs.balanceInherited;
    let basis = inputs.inheritedBasis;
    for (const row of choice.rows) {
      const earnings = Math.max(0, opening - basis);
      const recovered = Math.max(0, (row.fromInherited || 0) - earnings);
      basis = Math.max(0, basis - recovered);
      opening = row.inherited;
    }
    const end = choice.rows.at(-1);
    const taxable = end.k401 + end.tradIra + Math.max(0, end.inherited - basis);
    const expected = (end.total - .22 * taxable) / 1.03 ** 29;
    const difference = Math.abs(choice.wealth - expected);
    report.maxDifference = Math.max(report.maxDifference, difference);
    assert.ok(difference <= 1, JSON.stringify({inputs, choice:choice.name, expected, actual:choice.wealth}));
  }
}

for (const inheritedBasis of [150000, 300000]) {
  for (const balance401k of [300000, 500000, 900000]) {
    for (const ssAge of [67, 70]) {
      for (let baseExpenses = 40000; baseExpenses <= 105000; baseExpenses += 2500) {
        check({...zero,currentAge:62,retirementAge:62,planThroughAge:90,balance401k,
          balanceCash:150000,balanceTaxable:150000,balanceInherited:300000,
          inheritedPlanType:'nonqualifiedAnnuity',inheritedTaxType:'nonqualified',inheritedBasis,
          preReturn:.05,postReturn:.05,cashReturn:.03,inflation:.03,baseExpenses,
          ssIncome:28000,ssAge,inheritedDeathYear:2025,inheritedDeceasedBirthYear:1950});
      }
    }
  }
}
assert.equal(report.plans, 324);
assert.ok(report.eligible > 0);
console.log(report);

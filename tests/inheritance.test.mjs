import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeInputs, simulatePlan, parseSettingsText } from '../src/finance/engine.js';
import { hasNumericChanges } from '../src/ui/saveState.js';

for (const mode of ['single', 'couple']) {
  test(mode + ' credits one inheritance before or after retirement, with no tax on principal', () => {
    const inputs = normalizeInputs({mode});
    const plan = mode === 'single' ? inputs : inputs.couple.shared;
    Object.assign(plan, { projectionStartYear: 2026, cashReturn: 0, inflation: .05, balanceCash: 500000 });
    const people = mode === 'single' ? [inputs] : [inputs.couple.primary, inputs.couple.spouse];
    for (const person of people) {
      Object.assign(person, {currentAge: 55, retirementAge: 57, planThroughAge: 60});
    }
    const baseline = simulatePlan(inputs).yearlyData;
    plan.inheritanceAmount = 125000;
    for (const year of [null, 2025, 2026, 2027, 2028, 2031, 2032]) {
      plan.inheritanceYear = year;
      const rows = simulatePlan(inputs).yearlyData;
      for (const [i, row] of rows.entries()) {
        assert.equal(row.inheritanceReceived, row.year === year ? 125000 : 0);
        const received = year >= 2026 && row.year >= year;
        assert.equal(row.cash - baseline[i].cash, received ? 125000 : 0);
        assert.equal(row.magi, baseline[i].magi);
        assert.equal(row.tax, baseline[i].tax);
      }
    }
    plan.inheritanceYear = 2027;
    const enabled = structuredClone(inputs);
    plan.includeInheritance = false;
    assert.ok(hasNumericChanges(inputs, enabled));
    assert.deepEqual(simulatePlan(inputs).yearlyData, baseline);
    const restored = parseSettingsText('Scenario data v2: ' + JSON.stringify(inputs)).updates;
    const saved = mode === 'single' ? restored : restored.couple.shared;
    assert.equal(saved.inheritanceAmount, 0);
    assert.equal(saved.inheritanceYear, null);
    assert.deepEqual(saved.inheritances.map(e=>[e.kind,e.date,e.amount,e.included]),
      [['cash','2027-01-01',125000,false]]);
    assert.deepEqual(simulatePlan(restored).yearlyData,baseline);
  });
}

test('cash earns interest beginning in the selected year and funds spending', () => {
  const inputs = normalizeInputs({currentAge: 60, retirementAge: 60, planThroughAge: 62,
    inflation: 0, projectionStartYear: 2026, balanceCash: 0, baseExpenses: 10000,
    healthcarePre65: 0, cashReturn: .05, conversionMid: 0, balanceTaxable: 0,
    balance401k: 0, balanceTradIra: 0, balanceRoth: 0, balanceHsa: 0,
    inheritanceAmount: 110000, inheritanceYear: 2027});
  const [before, receipt] = simulatePlan(inputs).yearlyData;
  assert.equal(before.cash, 0);
  assert.equal(before.unmetCashFlow, 10000);
  assert.equal(receipt.fromCash, 10000);
  assert.equal(receipt.cash, 105000);
  assert.equal(receipt.magi, 5000);
});

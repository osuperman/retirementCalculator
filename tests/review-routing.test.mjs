import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_INPUTS, normalizeInputs, simulatePlan } from '../src/finance/engine.js';
import { hasFieldLabel } from '../src/finance/fieldLabels.js';
import { inputError } from '../src/finance/inputValidation.js';
import { newInheritance } from '../src/finance/inheritances.js';
import { zero, couple } from './fixtures.mjs';
import { buildReviewItems, fieldReviews, rules } from '../src/ui/reviewModel.js';

test('notice routing retains exact fallback and highlights only requested fields', () => {
  const message = 'The year you first put money in a Roth IRA is missing. We assume it is the first year of this plan.';
  const items = buildReviewItems([message]);
  assert.equal(items[0].message, message);
  assert.equal(fieldReviews(items, 'individual', 'rothFirstContributionYear').length, 1);
  assert.equal(fieldReviews(items, 'individual', 'medicareStartYear').length, 0);
});
test('couple review routes owner facts separately and MAGI to household', () => {
  const inputs = {mode:'couple',couple:{primary:{name:'Alex'},spouse:{name:'Sam'}}};
  const items = buildReviewItems(['Sam: Your HSA health plan is not entered. New HSA contributions are not counted yet.', 'Alex: Your income for one or both of the last two years is missing.'], inputs);
  assert.equal(fieldReviews(items, 'spouse', 'hsaCoverage').length, 1);
  assert.equal(fieldReviews(items, 'primary', 'hsaCoverage').length, 0);
  assert.equal(fieldReviews(items, 'shared', 'historicalMagi').length, 1);
});
test('only selected inheritances with no amount prompt a review, without blocking or changing the projection', () => {
  const entry = {...newInheritance('cash'), date:'2026-01-01'};
  for (const owner of ['individual','shared']) {
    const plan = inheritances => owner==='shared'
      ? {mode:'couple',couple:couple({}, {}, {inheritances})} : {...zero,inheritances};
    const reviews = inputs => {
      const {modelNotices,calculationValid}=simulatePlan(inputs).summary;
      assert.equal(calculationValid,true);
      return fieldReviews(buildReviewItems(modelNotices,inputs),owner,'inheritanceAmount');
    };
    const missing=plan([entry,newInheritance('retirement')]);
    assert.equal(inputError(missing),null);
    assert.deepEqual(simulatePlan(missing).yearlyData,simulatePlan(plan([])).yearlyData);
    const items=reviews(missing);
    assert.equal(items.length,1);
    assert.equal(items[0].blocking,false);
    assert.equal(reviews(plan([{...entry,included:false}])).length,0);
    assert.equal(reviews(plan([{...entry,amount:1000}])).length,0);
    assert.equal(reviews(plan([])).length,0);
  }
});
test('duplicate owner names offer both locations without silently choosing a spouse', () => {
  const inputs = {mode:'couple',couple:{primary:{name:'Alex'},spouse:{name:'Alex'}}};
  assert.deepEqual(buildReviewItems(['Alex: Your HSA health plan is not entered. New HSA contributions are not counted yet.'], inputs)[0].targets.map(t=>t.owner), ['primary','spouse']);
});
test('unknown and annual calculation notices are never dropped or mislabeled as missing fields', () => {
  const items = buildReviewItems(['New policy warning', '2040: Calculation did not converge']);
  assert.equal(items.length, 2);
  assert.deepEqual(items[0].targets, []);
  assert.equal(items[1].year, 2040);
});
test('every routing rule matches a notice the planner really shows', () => {
  const policy = readFileSync(new URL('../src/finance/policy.js', import.meta.url), 'utf8');
  for (const [prefix] of rules) assert.ok(policy.includes(`'${prefix}`), prefix);
});

test('details that stop the plan come first and are marked', () => {
  const inputs = normalizeInputs({ ...DEFAULT_INPUTS, useSepp: true });
  const { modelNotices, blockers } = simulatePlan(inputs).summary;
  const items = buildReviewItems(modelNotices, inputs, blockers);
  assert.ok(items.length > 1);
  assert.match(items[0].message, /^Early payments \(SEPP\) need.*can’t work out your plan/);
  assert.deepEqual(items.map(item => Boolean(item.blocking)), items.map((_, index) => index === 0));
});

test('every saved field has a plain on-screen name for error messages', () => {
  const normalized = normalizeInputs({ ...DEFAULT_INPUTS, mode: 'couple' });
  const keys = [DEFAULT_INPUTS, normalized.couple.primary, normalized.couple.shared].flatMap(Object.keys);
  const missing = [...new Set(keys)].filter(key => !['couple', 'scenarioVersion'].includes(key) && !hasFieldLabel(key));
  assert.deepEqual(missing, []);
  assert.match(inputError({ ...DEFAULT_INPUTS, taxableBasisPct: 3 }), /“How much of the brokerage account is money you put in”/);
});

test('early payments with impossible dates are marked as stopping the plan', () => {
  const inputs = normalizeInputs({ ...DEFAULT_INPUTS, useSepp: true, birthDate: '1966-02-01', seppStartDate: '2027-03-01', seppAccountAmount: 100000 });
  const { modelNotices, blockers } = simulatePlan(inputs).summary;
  const [first] = buildReviewItems(modelNotices, inputs, blockers);
  assert.ok(first.blocking && first.message.startsWith('New early payments (SEPP) must start'));
});

test('the old leftover-pay rule is raised only while someone still works', () => {
  const notices = over => simulatePlan(normalizeInputs({ ...DEFAULT_INPUTS, workingBudgetVersion: 1, ...over })).summary.modelNotices;
  const old = message => message.startsWith('This saved plan uses an older rule');
  assert.ok(notices({}).some(old));
  assert.ok(!notices({ currentAge: 66, retirementAge: 60 }).some(old));
});

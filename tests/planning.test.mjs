import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_INPUTS, DEFAULT_COUPLE_INPUTS, PROJECTION_START_YEAR } from '../src/finance/engine.js'
import { bestChoice, comparePlans, lossSchedule } from '../src/ui/planning.js'

test('loss comparison offsets gains, deducts available ordinary income and preserves excess', () => {
  const rows = lossSchedule([
    { year: 2026, age: 55, magi: 104000, realizedGain: 4000 },
    { year: 2027, age: 56, magi: 0, realizedGain: 0 },
    { year: 2028, age: 57, magi: 105000, realizedGain: 5000 },
  ], { primary: DEFAULT_INPUTS, shared: DEFAULT_INPUTS }, { year: 2026, carry: 1000, loss: 10000 })
  assert.deepEqual(rows.map(row => row.remaining), [4000, 4000, 0])
  assert.deepEqual(rows.map(row => row.deduction), [3000, 0, 0])
  assert.deepEqual(rows.map(row => row.offset), [4000, 0, 4000])
  assert.equal(Math.round(rows[0].savings), 3000 * .15 + 3000 * .22)
  assert.equal(Math.round(rows[2].savings), 4000 * .15)
})

test('harvesting starts in the chosen year in either projection mode', () => {
  for (const inputs of [DEFAULT_INPUTS, { mode: 'couple', couple: DEFAULT_COUPLE_INPUTS }]) {
    const rows = comparePlans(inputs, { kind: 'harvest', year: PROJECTION_START_YEAR + 1, carry: 0, loss: 50000 })
    assert.equal(rows[0].remaining, 0)
    assert.equal(rows[1].remaining + rows[1].offset + rows[1].deduction, 50000)
  }
})

test('comparison preserves the baseline and tests every remaining claim age pair', () => {
  const couple = structuredClone(DEFAULT_COUPLE_INPUTS)
  for (const person of [couple.primary, couple.spouse]) {
    Object.assign(person, { currentAge: 68, ssAge: 69, retirementAge: 68, planThroughAge: 75 })
  }
  const inputs = { mode: 'couple', couple }
  const original = structuredClone(inputs)
  const rows = comparePlans(inputs, { kind: 'social', legacy: 0 })
  assert.equal(rows.length, 10)
  assert.equal(rows[0].end, rows.find(row => row.label === 'Primary 69 · Spouse 69').end)
  assert.deepEqual(inputs, original)
  const survivor = comparePlans(inputs, { kind: 'survivor', year: PROJECTION_START_YEAR + 1, survivor: 75, legacy: 0 })
  assert.equal(survivor.length, 3)
  assert.ok(survivor.every(row => row.valid))
})

test('strategy grids use real projections, check legacy and rank earliest funded age', () => {
  const inputs = { ...DEFAULT_INPUTS, currentAge: 60, planThroughAge: 72, balanceCash: 5000000 }
  for (const [kind, count] of Object.entries({ retirement: 14, cash: 5, roth: 12, spending: 5, pension: 2 })) {
    const rows = comparePlans(inputs, { kind, legacy: 1e9, essential: 75, lump: 200000, cap: 100000 })
    assert.equal(rows.length, count)
    assert.ok(rows.every(row => row.valid && !row.meetsGoal))
    if (kind === 'retirement') assert.equal(rows[1].label, 'Retire at 60')
    if (kind === 'spending') assert.ok(rows[1].spending < rows[0].spending)
    if (kind === 'pension') assert.ok(rows[1].end > rows[0].end)
  }
})

test('the one-sentence answer never recommends a choice that is worse or runs short', () => {
  const row = (label, end, more = {}) => ({ label, end, valid: true, funded: true, meetsGoal: true, ...more })
  const now = row('Current plan', 100)
  assert.match(bestChoice('social', [now, row('Start at 70', 350)]), /Start at 70.*\$250 more/)
  assert.match(bestChoice('cash', [now, row('Cash last', 100)]), /No choice/)
  const gap = row('$0 a year', 0, { funded: false, meetsGoal: false, gap: 2000 })
  assert.match(bestChoice('roth', [now, gap], 95), /current plan covers expenses through age 95.*alternatives.*shortfall/)
  assert.match(bestChoice('roth', [{ ...now, funded: false, meetsGoal: false, gap: 3000 }, gap], 95), /Every option leaves a gap .* through age 95\. .*leaves the smallest shortfall/)
  assert.match(bestChoice('roth', [now, row('$0 a year', 0, { meetsGoal: false })]), /leave behind/)
  assert.match(bestChoice('cash', [row('Current plan', 0, { funded: false, meetsGoal: false }), row('Cash last', 9)]), /your current plan does not/)
  assert.match(bestChoice('cash', [now, { label: 'x', valid: false }]), /could not/)
  assert.equal(bestChoice('pension', [now, row('x', 1)]), null)
})

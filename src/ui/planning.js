import { scaledBudget } from '../finance/fundingStatus.js'
import { computeShortfallInfo, isCoupleMode, normalizeCoupleInputs, PROJECTION_START_YEAR, simulatePlan } from '../finance/engine.js'
import { distributionYears } from '../finance/policy.js'
import { afterTaxWealth } from '../finance/accountRules.js'
import { FILING_STATUS_PARAMS, getFederalTaxParams, totalTax } from '../finance/engine.js'

export const studies = {
  retirement: 'Retirement age',
  social: 'Social Security claiming',
  roth: 'Roth conversions',
  cash: 'Withdrawal order',
  spending: 'Spending guardrails',
  pension: 'Pension or rollover',
  harvest: 'Tax-loss harvesting',
  survivor: 'Survivor income',
}

// Approximate Schedule D with only eligible long-term losses. Contrast identical
// sales and income streams so portfolio growth never includes assumed savings.
export function lossSchedule(years, base, { year, loss, carry }) {
  const { primary, spouse, shared } = base
  const inflation = shared.inflation
  let baseline = carry
  let harvested = carry
  return years.map(row => {
    const status = spouse ? 'mfj' : primary.filingStatus
    const params = FILING_STATUS_PARAMS[status]
    const seniors = spouse
      ? Number(row.primaryAge >= 65) + Number(row.spouseAge >= 65)
      : row.age >= 65 ? (status === 'single' ? 1 : Math.min(2, shared.householdSize)) : 0
    const gains = Math.max(0, row.realizedGain || 0)
    const ordinary = Math.max(0, row.magi - gains)
    const indexed = Math.pow(1 + inflation, Math.max(0, row.year - 2026))
    const seniorBonus = row.year >= 2025 && row.year <= 2028
      ? seniors * Math.max(0, 6000 - .06 * Math.max(0, ordinary - params.obbbaPhaseOutStart)) : 0
    const standard = getFederalTaxParams(row.year, inflation, status).standardDeduction +
      seniors * params.seniorExtraStdDed2026 * indexed + seniorBonus
    function applyLoss(balance) {
      const offset = Math.min(balance, gains)
      const deduction = Math.min(3000, balance - offset, Math.max(0, ordinary - standard))
      const tax = totalTax(ordinary - deduction, gains - offset, row.year, 0, inflation, 0, 0, seniors, status, 0, 0)
      return { offset, deduction, remaining: balance - offset - deduction, tax }
    }
    const before = applyLoss(baseline)
    const after = applyLoss(harvested + (row.year === year ? loss : 0))
    baseline = before.remaining
    harvested = after.remaining
    return { year: row.year, gains, ...after, beforeTax: before.tax, savings: before.tax - after.tax }
  })
}

function ages(person, first, last, selected) {
  if (selected < person.currentAge) return [selected]
  const choices = []
  for (let age = Math.max(first, person.currentAge); age <= Math.min(last, person.planThroughAge); age++) {
    choices.push(age)
  }
  return choices.length ? choices : [selected]
}

function variants(kind, person, options) {
  if (kind === 'social') {
    return ages(person, 62, 70, person.ssAge).map(ssAge => ({ label: ssAge, changes: { ssAge } }))
  }
  if (kind === 'retirement') {
    return ages(person, person.currentAge, 75, person.retirementAge).map(retirementAge => ({
      label: retirementAge, changes: { retirementAge },
    }))
  }
  return Array.from({ length: 11 }, (_, index) => {
    const amount = Math.round(options.cap * index / 10)
    return {
      label: '$' + amount.toLocaleString('en-US'),
      changes: { rothSchedule: null, conversionBridge: amount, conversionMid: amount, conversionFinal: amount },
    }
  })
}

export function comparePlans(inputs, options) {
  const { kind, legacy } = options
  const couple = isCoupleMode(inputs)
  const base = couple ? normalizeCoupleInputs(inputs.couple) : { primary: inputs, shared: inputs }
  const { primary, spouse, shared } = base
  const start = shared.projectionStartYear ?? PROJECTION_START_YEAR
  if (kind === 'harvest') {
    const result = simulatePlan(inputs)
    if (!result.yearlyData.length || result.yearlyData.some(row => row.calculationValid === false)) {
      throw new Error('Resolve projection errors before comparing losses.')
    }
    if (spouse && (primary.deathYear != null || spouse.deathYear != null)) {
      throw new Error('Loss ownership after death requires individual tax records. Compare a plan without a death event.')
    }
    return lossSchedule(result.yearlyData, base, options)
  }
  const rows = []
  function add(label, primaryChange = {}, spouseChange = {}, household = {}, simulation = {}) {
    const a = { ...primary, ...primaryChange }
    const b = { ...spouse, ...spouseChange }
    const scenario = couple
      ? { ...inputs, couple: { primary: a, spouse: b, shared: { ...shared, ...household } } }
      : { ...a, ...household }
    if (kind==='social' && couple && ['primary','spouse'].includes(options.deathOwner)) {
      const owner = scenario.couple[options.deathOwner]
      owner.deathYear = options.year
      owner.deathMonth = 12
      owner.spouseInheritance = 'own'
    }
    const result = simulatePlan(scenario, simulation)
    const years = result.yearlyData
    const valid = result.summary.calculationValid && years.length > 0 && Number.isFinite(result.summary.portfolioAtEnd) &&
      years.every(year => year.calculationValid !== false && Number.isFinite(year.total))
    if (!valid) {
      rows.push({ label, valid: false })
      return
    }
    const sum = key => years.reduce((total, row) => total + (row[key] ?? 0), 0)
    const end = kind === 'roth'
      ? afterTaxWealth(years.at(-1),options.exitRate ?? 22,shared.inflation,start)
      : result.summary.portfolioAtEnd / (1 + shared.inflation) ** (years.at(-1).year - start + 1)
    const funded = computeShortfallInfo(result).status !== 'danger'
    const tax = sum('tax') + sum('ficaTax')
    const irmaa = sum('irmaaSurcharge')
    const aca = sum('acaSubsidy')
    const workYears = Math.max(0, a.retirementAge - a.currentAge) +
      (couple ? Math.max(0, b.retirementAge - b.currentAge) : 0)
    rows.push({
      label, valid, funded, end, tax, irmaa, aca, spending: sum('spending'),
      notices: result.summary.modelNotices ?? [],
      meetsGoal: funded && end >= legacy, gap: result.summary.totalUnmetCashFlow,
      score: kind === 'retirement' ? workYears : -end,
    })
  }
  add('Current plan')
  if (kind === 'cash') {
    for (const [cashStrategy, label] of Object.entries({
      cashFirst: 'Cash first', cashLast: 'Cash last', preserveReserve: 'Keep reserve', proportional: 'Proportional',
    })) add(label, {}, {}, { cashStrategy })
  } else if (kind === 'spending') {
    add('Essentials', {}, {}, scaledBudget(shared,shared.baseExpenses * options.essential / 100))
    add('Flexible', {}, {}, {}, { useFlexibleSpending: true })
    const yearlyReturns = Array(distributionYears(inputs, start)).fill(shared.postReturn)
    yearlyReturns[0] = -0.3
    add('Loss · fixed', {}, {}, {}, { yearlyReturns })
    add('Loss · flexible', {}, {}, {}, { yearlyReturns, useFlexibleSpending: true })
  } else if (kind === 'pension') {
    const owner = options.owner === 'spouse' && couple ? spouse : primary
    const rollover = { balanceTradIra: owner.balanceTradIra + options.lump, pensionIncome: 0 }
    add('IRA rollover', owner === primary ? rollover : {}, owner === spouse ? rollover : {})
  } else if (kind === 'survivor' && couple) {
    const death = { deathYear: options.year, deathMonth: 12, spouseInheritance: 'own' }
    const budget = { survivorBaseExpenses: shared.baseExpenses * options.survivor / 100 }
    add('Primary dies', death, { deathYear: null }, budget)
    add('Spouse dies', { deathYear: null }, death, budget)
  } else if (['social', 'retirement', 'roth'].includes(kind)) {
    const first = variants(kind, primary, options)
    const second = couple ? variants(kind, spouse, options) : [{ changes: {} }]
    for (const a of first) {
      for (const b of second) {
        add(couple ? a.label + ' / ' + b.label : String(a.label), a.changes, b.changes)
      }
    }
  }
  const baseline = rows.shift()
  if (['social', 'retirement', 'roth', 'cash'].includes(kind)) {
    rows.sort((a, b) => Number(b.valid) - Number(a.valid) ||
      Number(b.meetsGoal) - Number(a.meetsGoal) || Number(b.funded) - Number(a.funded) ||
      (a.funded ? a.score - b.score : a.gap - b.gap) || b.end - a.end)
  }
  return [baseline, ...rows]
}

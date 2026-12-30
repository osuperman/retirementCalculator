import { withdrawalOrders } from '../finance/fieldLabels.js'
import { scaledBudget, meetsPortfolioGoal } from '../finance/fundingStatus.js'
import { budgetForLevel } from '../finance/lifestyle.js'
import { computeShortfallInfo, isCoupleMode, normalizeCoupleInputs, PROJECTION_START_YEAR, simulatePlan } from '../finance/engine.js'
import { distributionYears } from '../finance/policy.js'
import { afterTaxWealth } from '../finance/accountRules.js'
import { FILING_STATUS_PARAMS, getFederalTaxParams, totalTax } from '../finance/engine.js'

export const studies = {
  retirement: 'When to retire',
  social: 'When to start Social Security',
  roth: 'Roth conversion amounts',
  cash: 'Compare withdrawal orders',
  spending: 'Spending less',
  pension: 'Keep a pension or take one payment',
  harvest: 'Selling investments at a loss to save tax',
  survivor: 'If one of you dies',
}

// One plain sentence for the comparisons that comparePlans ranks best first.
export function bestChoice(kind, [now, best], until) {
  if (!['retirement', 'social', 'roth', 'cash'].includes(kind) || !best) return null
  if (!best.valid) return 'We could not work out a result for the alternatives.'
  // A saved plan may fall outside the search (for example, retirement at 77).
  if (!best.funded && now.valid && now.funded) return `Your current plan covers expenses through age ${until}. All the alternatives we could calculate leave a shortfall.`
  if (!best.funded && now.valid && now.gap < best.gap) return `Your current plan has the smallest shortfall. You still need more to cover expenses through age ${until}.`
  if (!best.funded) return `Every option leaves a gap in what you’d need to cover your expenses through age ${until}. “${best.label}” leaves the smallest shortfall.`
  if (!best.meetsGoal && now.valid && now.meetsGoal) return 'Only your current plan covers expenses and leaves as much as you want to leave behind.'
  if (!best.meetsGoal) return `Your money lasts to age ${until}, but no choice we tried leaves as much as you want to leave behind.`
  if (kind === 'retirement') return `The fewest years of work where your money lasts to age ${until}: “${best.label}”.`
  if (now.valid && !now.meetsGoal) return `“${best.label}” works, and your current plan does not. It leaves the most money of the choices we tried.`
  const extra = Math.round(best.end - now.end)
  return !now.valid ? `“${best.label}” leaves the most money of the choices we tried.`
    : extra > 0 ? `“${best.label}” leaves the most money: $${extra.toLocaleString('en-US')} more than your current plan, at today’s prices.`
      : 'No choice we tried leaves more money than your current plan.'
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
    if (!result.summary.calculationValid || !result.yearlyData.length || result.yearlyData.some(row => row.calculationValid === false)) {
      throw new Error('Your plan has a problem that must be fixed first. Open “Edit my plan” to see what to fix.')
    }
    if (spouse && (primary.deathYear != null || spouse.deathYear != null)) {
      throw new Error('This comparison does not work when your plan includes a year of death. Remove it, then try again.')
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
    // Working-year tax only covers the amount beyond salary withholding.
    // Compare the full annual liability, including payroll, for every choice.
    const tax = years.reduce((total, row) => total + (row.fullYearTax ?? row.tax) + (row.ficaTax ?? 0), 0)
    const irmaa = sum('irmaaSurcharge')
    const aca = sum('acaSubsidy')
    const workYears = Math.max(0, a.retirementAge - a.currentAge) +
      (couple ? Math.max(0, b.retirementAge - b.currentAge) : 0)
    rows.push({
      label, valid, funded, end, tax, irmaa, aca, spending: sum('spending'),
      notices: result.summary.modelNotices ?? [],
      meetsGoal: funded && meetsPortfolioGoal(end, legacy), gap: result.summary.totalUnmetCashFlow,
      score: kind === 'retirement' ? workYears : -end,
    })
  }
  add('Current plan')
  if (kind === 'cash') {
    for (const [cashStrategy, label] of Object.entries(withdrawalOrders)) add(label, {}, {}, { cashStrategy })
  } else if (kind === 'spending') {
    add('Essentials only', {}, {}, shared.lifestyleBudget?.enabled
      ? budgetForLevel(shared,'essential') : scaledBudget(shared,shared.baseExpenses * options.essential / 100))
    add('Spend less after a bad year', {}, {}, {}, { useFlexibleSpending: true })
    const yearlyReturns = Array(distributionYears(inputs, start)).fill(shared.postReturn)
    yearlyReturns[0] = -0.3
    add('Big loss, spend the same', {}, {}, {}, { yearlyReturns })
    add('Big loss, spend less after it', {}, {}, {}, { yearlyReturns, useFlexibleSpending: true })
  } else if (kind === 'pension') {
    const owner = options.owner === 'spouse' && couple ? spouse : primary
    const rollover = { balanceTradIra: owner.balanceTradIra + options.lump, pensionIncome: 0 }
    add('One payment into an IRA', owner === primary ? rollover : {}, owner === spouse ? rollover : {})
  } else if (kind === 'survivor' && couple) {
    const death = { deathYear: options.year, deathMonth: 12, spouseInheritance: 'own' }
    const budget = { survivorBaseExpenses: shared.baseExpenses * options.survivor / 100, survivorBaseExpensesItems:null }
    add(`If ${primary.name} dies`, death, { deathYear: null }, budget)
    add(`If ${spouse.name} dies`, { deathYear: null }, death, budget)
  } else if (['social', 'retirement', 'roth'].includes(kind)) {
    const first = variants(kind, primary, options)
    const second = couple ? variants(kind, spouse, options) : [{ changes: {} }]
        const choice = a => couple ? primary.name + ' ' + a.label
      : { retirement: 'Retire at ', social: 'Start at ', roth: '' }[kind] + a.label + (kind === 'roth' ? ' a year' : '')
    for (const a of first) {
      for (const b of second) {
        add(choice(a) + (couple ? ' · ' + spouse.name + ' ' + b.label : ''), a.changes, b.changes)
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

import { ageLabel, yearInText } from './yearLabels.js';
import { computeShortfallInfo, fmtMoney, getDisplayInputs, simulatePlan, updatePerson } from '../finance/engine.js';
import { fieldLabel } from '../finance/fieldLabels.js';
import { inputError } from '../finance/inputValidation.js';
import { hasRetirementSpending } from './planStories.js';

// A setting can have a companion value, such as the flag recording whether
// salary was confirmed. Keep whole lists together so rows never lose a field.
const linked = [
  ['salaryIncome','salaryConfirmed'], ['rmdStartAge','rmdOverride','rmdAgeChecked'],
  ['currentEmployerPlan','pastPlanPenaltyChecked'], ['ssMonthlyEarnings','evenPayChecked'],
  ['healthcarePre65','healthcarePre65Zero'], ['healthcarePost65','healthcarePost65Zero'],
  ['baseExpenses','lifestyleBudget','retirementSpendingZeroConfirmed'],
  ['workingExpenses','workingExpensesItems'], ['survivorBaseExpenses','survivorBaseExpensesItems'],
];

export function changeGroups(changes) {
  if (changes.some(c => c.path === 'mode')) return [];
  const groups = new Map();
  for (const change of changes) {
    const path = change.path.split('.');
    const couple = path[0] === 'couple';
    const owner = couple ? path[1] : null;
    const field = path[couple ? 2 : 0];
    if (!field || !/^[a-z][a-z0-9]*$/i.test(field) || ['constructor','prototype','accountList','coupleInitialized'].includes(field)) continue;
    if (couple && !['primary','spouse','shared'].includes(owner)) continue;
    const fields = linked.find(items => items.includes(field)) ?? [field];
    const key = [owner,...fields].join('.');
    if (!groups.has(key)) groups.set(key, { key, owner, fields, changes:[] });
    groups.get(key).changes.push(change);
  }
  return [...groups.values()].map(group => {
    const changed = group.changes;
    const title = changed.length === 1 ? changed[0].label :
      (group.owner ? fieldLabel(group.owner) + ': ' : '') +
      (group.fields.includes('lifestyleBudget') ? 'Everyday costs in retirement' : fieldLabel(group.fields[0]));
    return { ...group, title };
  });
}

// Estate goals never change the projection, and their page keeps its own draft. Undo them with the rest.
export const isEstate = group => group.fields.includes('estatePlan');

function updateAutomaticAge(person, year) {
  if (person.rmdOverride) return person;
  return updatePerson(person,{},year);
}

function swapSetting(base, source, group) {
  const plan = structuredClone(base);
  const target = group.owner ? plan.couple[group.owner] : plan;
  const from = group.owner ? source.couple[group.owner] : source;
  for (const field of group.fields) {
    if (Object.hasOwn(from,field)) target[field] = structuredClone(from[field]);
    else delete target[field];
    // Undo the breakdown with its balance. Other accounts stay untouched.
    if (from.accountList?.[field]) {
      target.accountList ??= {};
      target.accountList[field]=structuredClone(from.accountList[field]);
    } else if (target.accountList?.[field]) {
      delete target.accountList[field];
      if (!Object.keys(target.accountList).length) delete target.accountList;
    }
  }
  if (group.fields.includes('currentAge') || group.fields.includes('projectionStartYear') || group.fields.includes('rmdOverride')) {
    if (!group.owner) return updateAutomaticAge(plan);
    const year = plan.couple.shared.projectionStartYear;
    for (const person of ['primary','spouse']) {
      if (group.owner === person || group.owner === 'shared') {
        plan.couple[person] = updateAutomaticAge(plan.couple[person],year);
      }
    }
  }
  return plan;
}

// A closing balance includes the last year's price growth, as on Summary.
function closingValue({inputs,results}, real) {
  const rows = results.yearlyData;
  return Math.round(computeShortfallInfo(results).endBalance /
    (real ? (1 + getDisplayInputs(inputs).inflation) ** (rows.at(-1).year - rows[0].year + 1) : 1));
}

// What an edit did, as one sentence about the bills and one change in the ending balance.
export function planEffect(beforePlan, afterPlan, real) {
  const before = beforePlan.results;
  const after = afterPlan.results;
  if (!before.summary.calculationValid || !after.summary.calculationValid ||
      !before.yearlyData.length || !after.yearlyData.length) {
    return {coverage:'Check the missing details before relying on this comparison.',change:null};
  }
  const a = computeShortfallInfo(before);
  const b = computeShortfallInfo(after);
  const first = a.firstShortfallYear;
  const next = b.firstShortfallYear;
  const start = before.yearlyData[0].year;
  const end = before.yearlyData.at(-1).year;
  if (after.yearlyData[0].year !== start || after.yearlyData.at(-1).year !== end) {
    return {change:null,coverage:'The projection would cover ' + yearInText(after.yearlyData[0].year,after) + ' through ' + yearInText(after.yearlyData.at(-1).year,after) +
      '. The dates differ, so the ending portfolio values aren’t directly comparable.' +
      (next ? ' You’d first fall short in ' + yearInText(next,after) + '.' : '')};
  }
  let coverage;
  const short = Boolean(next) || b.status === 'danger';
  if (next) {
    coverage = 'You’d ' + (first === next ? 'still ' : '') + 'first fall short in ' + yearInText(next,after) +
      (first && first !== next ? ' instead of ' + yearInText(first,before) : '') + '.';
  } else if (b.status === 'danger') coverage = 'Your available funds wouldn’t cover all your expenses.';
  else {
    coverage = 'You’d ' + (a.status !== 'danger' ? 'still ' : '') + 'cover all your bills through ' + yearInText(end,after) + '.' +
      (first ? ' Before, you’d fall short at ' + ageLabel(first,before).toLowerCase() + '.' : '');
  }
  const from = closingValue(beforePlan,real);
  const to = closingValue(afterPlan,real);
  return Number.isFinite(to - from) ? {coverage,short,before:from,after:to,change:to - from,year:end} : {coverage,short,change:null};
}

// Where the plan stands before any edit.
export function planStanding(plan, real) {
  const standing = planEffect(plan,plan,real);
  return {...standing,coverage:standing.coverage.replace('still ','')};
}

export const dollarBasis = real => real ? 'today’s dollars' : 'future dollars';
export const sameEnding = 'Your ending portfolio value would stay about the same.';

export function effectDescription(before, after, real) {
  const {coverage,change} = planEffect(before,after,real);
  if (change === null) return coverage;
  return coverage + ' ' + (change ? 'You’d finish with ' + fmtMoney(Math.abs(change)) + (change > 0 ? ' more' : ' less') +
    ' in ' + dollarBasis(real) + '.' : sameEnding);
}

function sameHousehold(baseline, inputs, group) {
  return group && baseline.inputs.mode === inputs.mode;
}

// Reverse one edit and keep the rest. Returns the new plan, or why it can't be done alone.
export function undoSetting(baseline, inputs, group) {
  if (!sameHousehold(baseline,inputs,group)) return {issue:'Compare plans for the same household to undo one setting.'};
  try {
    const undo = swapSetting(inputs,baseline.inputs,group);
    const error = inputError(undo);
    if (error) return {issue:'To undo this, check the related entries first. ' + error};
    if (simulatePlan(undo).summary.calculationValid === false) {
      return {issue:'Undoing this alone would leave the plan incomplete. Review the related settings together.'};
    }
    const owner = group.owner ? undo.couple[group.owner] : undo;
    const current = group.owner ? inputs.couple[group.owner] : inputs;
    return {undo, checkAccounts:group.fields.some(field => owner.accountList?.[field] || current.accountList?.[field])};
  } catch {
    return {issue:'We couldn’t undo that setting by itself. Check the related entries in Edit my plan.'};
  }
}

// Run on request only. Never write to the saved scenario or the user's inputs.
export function testSetting(baseline, inputs, group, real) {
  if (!sameHousehold(baseline,inputs,group)) return {issue:'Compare plans for the same household to test one setting.'};
  try {
    const isolated = swapSetting(baseline.inputs,inputs,group);
    const issue = inputError(isolated);
    if (issue) return {effect:'This change also needs another setting. ' + issue};
    const test = {inputs:isolated,results:simulatePlan(isolated)};
    if (!hasRetirementSpending(isolated,test.results) || !hasRetirementSpending(baseline.inputs,baseline.results)) {
      return {effect:'Enter retirement expenses in both versions to compare how far your portfolio could go.'};
    }
    return {effect:effectDescription(baseline,test,real)};
  } catch {
    return {issue:'We couldn’t test that setting by itself. Check the related entries in Edit my plan.'};
  }
}

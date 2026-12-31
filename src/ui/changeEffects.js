import { yearInText } from './yearLabels.js';
import { computeShortfallInfo, fmtMoneyFull, simulatePlan, updatePerson } from '../finance/engine.js';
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
      (group.owner ? fieldLabel(group.owner) + ' · ' : '') +
      (group.fields.includes('lifestyleBudget') ? 'Everyday costs in retirement' : fieldLabel(group.fields[0]));
    return { ...group, title };
  });
}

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

export function effectDescription(before, after) {
  if (!before.summary.calculationValid || !after.summary.calculationValid ||
      !before.yearlyData.length || !after.yearlyData.length) {
    return 'Check the missing details before relying on this comparison.';
  }
  const a = computeShortfallInfo(before);
  const b = computeShortfallInfo(after);
  const start = before.yearlyData[0].year;
  const end = before.yearlyData.at(-1).year;
  if (after.yearlyData[0].year !== start || after.yearlyData.at(-1).year !== end) {
    return 'The projection would cover ' + yearInText(after.yearlyData[0].year,after) + ' through ' + yearInText(after.yearlyData.at(-1).year,after) +
      '. The dates differ, so the ending portfolio values aren’t directly comparable.' +
      (b.firstShortfallYear ? ' You’d first fall short in ' + yearInText(b.firstShortfallYear,after) + '.' : '');
  }
  const first = a.firstShortfallYear;
  const next = b.firstShortfallYear;
  const lines = [];
  if (first && next && first !== next) {
    lines.push('The first year you’d need extra money would move from ' + yearInText(first,before) + ' to ' + yearInText(next,after) + '.');
  } else if (next) {
    lines.push('You’d ' + (first ? 'still ' : '') + 'first fall short in ' + yearInText(next,after) + '.');
  } else if (b.status === 'danger') lines.push('Your available funds wouldn’t cover all your expenses.');
  else lines.push('You’d ' + (a.status !== 'danger' ? 'still ' : '') + 'cover all your bills through ' + yearInText(end,after) + '.');
  const delta = Math.round(b.endBalance) - Math.round(a.endBalance);
  if (Number.isFinite(delta)) lines.push(delta ?
    'You’d finish with ' + fmtMoneyFull(Math.abs(delta)) + (delta > 0 ? ' more' : ' less') + ' in future dollars.' :
    'Your ending portfolio value would stay about the same.');
  return lines.join(' ');
}

// Run on request only. Never write to the saved scenario or the user's inputs.
export function testSetting(baseline, inputs, group) {
  if (!group || baseline.inputs.mode !== inputs.mode) return {issue:'Compare plans for the same household to test one setting.'};
  if (group.fields.includes('estatePlan')) {
    return { issue:'Estate goals affect your legacy estimate. Review these choices together in Estate & beneficiaries.' };
  }
  try {
    const isolated = swapSetting(baseline.inputs,inputs,group);
    const undo = swapSetting(inputs,baseline.inputs,group);
    const issue = inputError(isolated);
    const previous = baseline.results;
    const test = issue ? null : simulatePlan(isolated);
    let effect;
    if (issue) effect = 'This change also needs another setting. ' + issue;
    else if (!hasRetirementSpending(isolated,test) || !hasRetirementSpending(baseline.inputs,previous)) {
      effect = 'Enter retirement expenses in both versions to compare how far your portfolio could go.';
    } else effect = effectDescription(previous,test);
    const undoError = inputError(undo);
    if (undoError) return { effect, issue:'To undo this, check the related entries first. ' + undoError };
    if (simulatePlan(undo).summary.calculationValid === false) {
      return { effect, issue:'Undoing this alone would leave the plan incomplete. Review the related settings together.' };
    }
    const owner = group.owner ? undo.couple[group.owner] : undo;
    const current = group.owner ? inputs.couple[group.owner] : inputs;
    return { effect, undo, checkAccounts:group.fields.some(field => owner.accountList?.[field] || current.accountList?.[field]) };
  } catch {
    return {issue:'We couldn’t test that setting by itself. Check the related entries in Edit my plan.'};
  }
}

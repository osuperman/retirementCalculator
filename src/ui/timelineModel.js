import { computeShortfallInfo, updatePerson } from '../finance/engine.js';
import { inputError } from '../finance/inputValidation.js';
import { COST_SECTIONS } from './navigation.js';
import { homeSaleFor, saleDetail } from './homeSale.js';
import { inheritancesFor } from './inheritance.js';

export function timelineEvents(inputs, results, real=false) {
  const rows = results.yearlyData;
  if (!rows.length) return [];
  const start = rows[0].year;
  const end = rows.at(-1).year;
  const couple = inputs.mode === 'couple';
  const shared = couple ? inputs.couple.shared : inputs;
  const events = [];
  const add = (year, label, target = {}, edit, detail) => {
    if (year >= start && year <= end) events.push({ year, label, target, edit, detail });
  };
  const home = { cost:COST_SECTIONS[0] };
  const expense = { cost:COST_SECTIONS[1] };
  const sharedEdit = field => ({field, owner:couple ? 'shared' : 'individual'});
  add(start, 'Plan begins', {section:'Year your plan starts'});
  if (shared.lifestyleBudget?.enabled) {
    const primary = couple ? inputs.couple.primary : inputs;
    for (const phase of shared.lifestyleBudget.phases) {
      add(start + phase.age - primary.currentAge, phase.label + ' · spending at ' + phase.percent + '%', {lifestyle:true});
    }
  }
  for (const owner of couple ? ['primary', 'spouse'] : ['individual']) {
    const person = couple ? inputs.couple[owner] : inputs;
    const who = person.name || (owner === 'primary' ? 'Primary' : 'Spouse');
    const section = (single, joint) => ({section:couple ? who + ': ' + joint : single});
    const ageEdit = field => ({owner, field, birthYear:start-person.currentAge});
    const yearAt = age => start + age - person.currentAge;
    const first = key => rows.find(row => (couple ? row.ownerDetails?.[owner] : row)?.[key] > 0)?.year;
    const milestone = (year, label, target, edit) => {
      if (couple && person.deathYear && year > person.deathYear) return;
      add(year, couple ? who + ' · ' + label : label, target, edit);
    };
    const ages = section('Your ages','ages');
    const income = section('Income','income');
    const roth = section('Moving money to a Roth IRA','required withdrawals and Roth conversions');
    const retirement = yearAt(person.retirementAge);
    milestone(Math.max(start,retirement), retirement < start ? 'Already retired' : 'Retirement', ages,
      retirement < start ? null : ageEdit('retirementAge'));
    if (person.pensionIncome > 0) milestone(yearAt(person.pensionStartAge), 'Pension starts', income, ageEdit('pensionStartAge'));
    if (person.ssIncome > 0) milestone(yearAt(Math.min(70,person.ssAge)), 'Social Security claim', income, ageEdit('ssAge'));
    if (person.partTimeIncome > 0 && person.partTimeYears > 0) milestone(retirement + person.partTimeYears, 'Part-time income ends', income);
    milestone(person.medicareStartYear ?? yearAt(65), 'Medicare enrollment', {setting:{owner, fields:['medicareStartYear']}}, {owner,field:'medicareStartYear'});
    milestone(first('conversion'), 'First projected Roth conversion', roth);
    milestone(first('rmdAmount'), 'First projected required withdrawal', section('Advanced tax settings','required withdrawals and Roth conversions'));
    if (couple) milestone(person.deathYear,'Modeled death', {setting:{owner, fields:['deathYear']}}, {owner,field:'deathYear'});
  }
  if(shared.monthlyRent>0){
    add(shared.rentStartYear??start,'Rent starts',home);
    add(shared.rentEndYear,'Last rental year',home);
  }
  if (shared.mortgageBalance > 0 && shared.mortgageMonths > 0) {
    const payoff = start + Math.ceil(shared.mortgageMonths / 12) - 1;
    if (!shared.saleYear || payoff < shared.saleYear) add(payoff,'Last mortgage payment',home);
  }
  const sale=homeSaleFor(inputs,results,real);
  add(shared.saleYear,'Home sale',home,sharedEdit('saleYear'),sale ? saleDetail(sale) : undefined);
  add(shared.moveYear,'Move to another state',{cost:COST_SECTIONS[2]},sharedEdit('moveYear'));
  if (shared.expenseAmount > 0) add(shared.expenseYear,'One-time expense',expense,sharedEdit('expenseYear'));
  if (shared.careCost > 0 && shared.careYears > 0) add(shared.careYear,'Long-term care starts',expense,sharedEdit('careYear'),shared.careYears + (shared.careYears === 1 ? ' year' : ' years'));
  for (const entry of inheritancesFor(inputs,results,real)) {
    add(entry.year,'Inheritance',{section:'Inheritances'},undefined,entry.detail);
  }
  if (shared.ssReductionRate > 0) add(shared.ssReductionYear,'Social Security cut',{page:'special'},sharedEdit('ssReductionYear'));
  if (shared.retirementShockRate != null) add(rows.find(r => r.phase !== 'accumulation')?.year, 'Market decline', {stress:true});
  if (results.summary.calculationValid) add(computeShortfallInfo(results).firstShortfallYear,'First year with a shortfall', {year:true});
  const lastOwner = couple && inputs.couple.spouse.planThroughAge - inputs.couple.spouse.currentAge > inputs.couple.primary.planThroughAge - inputs.couple.primary.currentAge ? 'spouse' : 'primary';
  const finalPerson = couple ? inputs.couple[lastOwner] : inputs;
  add(end, 'Plan ends', {section:couple ? (finalPerson.name || (lastOwner === 'spouse' ? 'Spouse' : 'Primary')) + ': ages' : 'Your ages'});
  return events.sort((a,b) => a.year-b.year);
}

export function moveEvent(inputs, edit, year) {
  const {owner, field, birthYear} = edit;
  const value = birthYear == null ? year : year - birthYear;
  if (!Number.isInteger(year)) throw Error('Choose a whole year.');
  if (field === 'ssAge' && (value < 62 || value > 70)) throw Error('Choose a Social Security age from 62 to 70.');
  const edits = {[field]:value};
  const next = owner === 'individual' ? updatePerson(inputs, edits) : {
    ...inputs, couple:{...inputs.couple, [owner]:owner === 'shared'
      ? {...inputs.couple.shared, ...edits}
      : updatePerson(inputs.couple[owner], edits, inputs.couple.shared.projectionStartYear)},
  };
  const issue = inputError(next);
  if (issue) throw Error(issue);
  return next;
}

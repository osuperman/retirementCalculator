import { rmdStartAgeForBirthYear } from '../finance/engine.js';
import { ageLabel } from './yearLabels.js';

function dates(person, year, age) {
  const [birth, month] = (person.birthDate || '').split('-').map(Number);
  const born = birth || year - age;
  const rmdAge = person.rmdOverride ? person.rmdStartAge : rmdStartAgeForBirthYear(born);
  return {
    half: born + ((month || person.ssBirthMonth || 1) > 6 ? 60 : 59),
    social: born + 62, birthday: born + 65,
    medicare: person.medicareStartYear ?? born + 65,
    rmd: born + rmdAge,
  };
}

export function navigationYears(rows, inputs) {
  if (!rows.length) return [];
  const first = rows[0];
  const couple = inputs.mode === 'couple' && inputs.couple;
  const people = [dates(couple?.primary || inputs, first.year, first.primaryAge ?? first.age)];
  if (couple) people.push(dates(couple.spouse, first.year, first.spouseAge));
  const medicare = Math.min(...people.map(p => p.medicare));
  const rmd = Math.min(...people.map(p => p.rmd));
  const paid = row => row.grossSalary > 0 || row.wages > 0 || row.partTimeGross > 0 || row.partTime > 0;
  return rows.map((row, i) => {
    const {year} = row;
    const phase = year >= rmd ? 'Required withdrawals' : paid(row) ? 'Part-time work'
      : year >= medicare ? 'Medicare years' : 'Bridge to Medicare';
    const events = [];
    const add = (tag, text) => events.push({tag, text});
    if (!i) add('Plan starts', 'This is the first year of your plan.');
    if (i && paid(rows[i-1]) && !paid(row)) add('Work stops', 'Your plan no longer counts on pay from work.');
    people.forEach((p, index) => {
      const who = couple ? (index ? 'Spouse' : 'Primary') : '';
      const mark = (tag, text) => add(who ? who+' · '+tag : tag, who ? who+' — '+text : text);
      if (year === p.half) mark('Turn 59½ · Early penalty ends', 'The usual 10% early withdrawal penalty ends at 59½.');
      if (year === p.social) mark('Turn 62 · Social Security option', 'At 62, you may qualify for reduced Social Security retirement benefits.');
      if (year === p.birthday) mark('Turn 65 · Medicare', 'Most people qualify for Medicare at 65.');
      if (year === p.medicare && year !== p.birthday) mark('Medicare starts', 'Your plan starts Medicare coverage this year.');
      if (year === p.rmd) mark('First RMD year', 'Your plan starts checking for required minimum withdrawals from eligible accounts.');
    });
    if (i === rows.length-1) add('Plan ends', 'This is the last year your plan covers.');
    return {year, gap:row.unmetCashFlow > 0, age:ageLabel(year,row), primary:row.primaryAge ?? row.age, phase, events};
  });
}

export function yearGroups(years, selected, keyOnly) {
  const groups = [];
  for (const item of years) {
    if (groups.at(-1)?.phase !== item.phase)
      groups.push({phase:item.phase, id:item.year, start:item.primary, items:[]});
    const group = groups.at(-1);
    group.end = item.primary;
    if (!keyOnly || item.events.length || item.gap || item.homeSale || item.inheritance || item.year === selected) group.items.push(item);
  }
  return groups.filter(group => group.items.length);
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { navigationYears, yearGroups } from '../src/ui/yearNavigation.js';

const rows = Array.from({length:21},(_,i)=>({year:2032+i,age:56+i}));
const tags = (years, tag) => years.filter(y=>y.events.some(e=>e.tag.startsWith(tag))).map(y=>y.year);

test('pay, coverage and required withdrawal boundaries use plan years',()=>{
  const years = navigationYears(rows.map((r,i)=>({...r,wages:i===0?100:0,partTime:i===1?10:0})),{medicareStartYear:2042});
  assert.deepEqual(yearGroups(years,2032,false).map(g=>[g.phase,g.start,g.end]),[
    ['Part-time work',56,57],['Bridge to Medicare',58,65],['Medicare years',66,74],['Required withdrawals',75,76]
  ]);
  assert.deepEqual(tags(years,'Work stops'),[2034]);
  assert.deepEqual(tags(years,'Turn 65'),[2041]);
  assert.deepEqual(tags(years,'First RMD'),[2051]);
  const retired = navigationYears(rows,{});
  assert.equal(retired[0].phase,'Bridge to Medicare');
  assert.deepEqual(tags(retired,'Work stops'),[]);
  assert.deepEqual(tags(navigationYears(rows,{rmdOverride:true,rmdStartAge:73}),'First RMD'),[2049]);
});

test('calendar birthdays, half birthdays and the earlier RMD cohort',()=>{
  for (const [date,half] of [['1976-01-01',2035],['1976-06-30',2035],['1976-07-01',2036],['1976-12-31',2036]]) {
    const years=navigationYears(rows,{birthDate:date});
    assert.deepEqual(tags(years,'Turn 59'),[half]);
    assert.deepEqual(tags(years,'Turn 62'),[2038]);
    assert.deepEqual(tags(years,'Turn 65'),[2041]);
  }
  assert.deepEqual(tags(navigationYears(rows,{ssBirthMonth:12}),'Turn 59'),[2036]);
  assert.deepEqual(tags(navigationYears(rows.map(r=>({...r,year:r.year-17})),{}),'First RMD'),[2032]);
});

test('key years include gaps and selection, preserving full phase ranges',()=>{
  const years=navigationYears(rows.map((r,i)=>({...r,unmetCashFlow:i===2?1:0})),{});
  const groups=yearGroups(years,2033,true);
  assert.equal(groups[0].end,64);
  assert.deepEqual(groups.flatMap(g=>g.items.map(r=>r.year)),[2032,2033,2034,2035,2038,2041,2051,2052]);
});

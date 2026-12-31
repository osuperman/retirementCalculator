import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_INPUTS, DEFAULT_COUPLE_INPUTS, normalizeInputs, simulatePlan } from '../src/finance/engine.js';
import { clearShock, stressFigures, stressOptions, stressedPlan, stressTrial } from '../src/ui/stressModel.js';
import { moveEvent, timelineEvents } from '../src/ui/timelineModel.js';

const household = {...DEFAULT_COUPLE_INPUTS, shared:{...DEFAULT_COUPLE_INPUTS.shared, projectionStartYear:2026}};
const plan = changes => normalizeInputs({...DEFAULT_INPUTS, projectionStartYear:2026, couple:household, ...changes});
const events = inputs => timelineEvents(inputs, simulatePlan(inputs));

test('timeline types distinguish every event even for custom labels and shared years', () => {
  const inputs = plan({
    currentAge:60, retirementAge:58, pensionIncome:1000, pensionStartAge:62, ssIncome:23000, ssAge:67,
    partTimeIncome:5000, partTimeYears:4, mortgageBalance:120000, mortgageMonths:24, saleYear:2030, netProceeds:130000,
    moveYear:2031, monthlyRent:1400, rentStartYear:2031, rentEndYear:2032, expenseYear:2033, expenseAmount:2000,
    careCost:80000, careYear:2042, careYears:2, inheritanceAmount:80000, inheritanceYear:2030, includeInheritance:true,
    ssReductionRate:.1, ssReductionYear:2040, retirementShockRate:-.25, baseExpenses:300000,
    lifestyleBudget:{enabled:true,level:'desired',simpleAnnual:300000,
      items:[{label:'Household',essential:20000,desired:25000,from:null,to:null}],
      phases:[{age:65,label:'Later',percent:80}]},
  });
  const list = events(inputs);
  assert.deepEqual(Object.fromEntries(list.map(e=>[e.type,e.label])),{
    start:'Plan begins', retirement:'Already retired', decline:'Market decline', mortgage:'Last mortgage payment',
    shortfall:'First year with a shortfall', pension:'Pension starts', workEnd:'Part-time income ends',
    sale:'Home sale', inheritance:'Inheritance', spending:'Later · spending at 80%', medicare:'Medicare enrollment',
    rentStart:'Rent starts', move:'Move to another state', rentEnd:'Last rental year', social:'Social Security claim',
    expense:'One-time expense', benefitCut:'Social Security cut', care:'Long-term care starts', end:'Plan ends',
  });
  assert.deepEqual(list.filter(e=>e.year===2031).map(e=>e.type),['spending','medicare','rentStart','move']);
  const joint = plan({mode:'couple'});
  Object.assign(joint.couple.primary,{name:'Lee',deathYear:2048});
  const milestones = events(joint);
  assert.equal(milestones.find(e=>e.label==='Lee · Modeled death').type,'death');
  assert.equal(milestones.find(e=>e.label==='Lee · Retirement').type,'retirement');
});

test('timeline uses actual plan years, sale overrides later payoff, and skipped events stay off the timeline', () => {
  const inputs = plan({
    retirementAge:60, currentAge:45, mortgageBalance:200000,mortgageMonths:25,
    saleYear:2027,netProceeds:125000,deathYear:null,includeInheritance:false,inheritanceYear:2028,inheritanceAmount:80000,
    careCost:90000, careYear:2060, careYears:2, expenseYear:2090,expenseAmount:1000,
  });
  const list = events(inputs);
  const labels = list.map(e=>e.label);
  assert.equal(list[0].year,2026);
  assert.equal(list.find(item=>item.label==='Retirement').year,2041);
  assert.equal(list.find(item=>item.label==='Home sale').year,2027);
  assert.ok(labels.includes('Long-term care starts'));
  assert.ok(!labels.includes('Last mortgage payment') && !labels.includes('Inheritance') && !labels.includes('One-time expense'));
  assert.equal(events({...inputs,saleYear:2031}).find(item=>item.label==='Last mortgage payment').year,2028);
  const revised = moveEvent(inputs,list.find(item=>item.label==='Home sale').edit,2045);
  assert.equal(revised.saleYear,2045);
  assert.equal(inputs.saleYear,2027);
});

test('couple events move the intended person or shared field, leaving the original plan unchanged', () => {
  const inputs = plan({mode:'couple'});
  const {primary,spouse,shared} = inputs.couple;
  spouse.name = 'Casey';
  spouse.ssIncome = 20000;
  shared.expenseYear = 2030;
  shared.expenseAmount = 5000;
  const list = events(inputs);
  const claim = list.find(e=>e.label==='Casey · Social Security claim');
  const moved = moveEvent(inputs,claim.edit,2026+69-spouse.currentAge);
  assert.equal(moved.couple.spouse.ssAge,69);
  assert.equal(moved.couple.primary,primary);
  assert.equal(moved.couple.shared,shared);
  assert.throws(()=>moveEvent(inputs,claim.edit,2026+71-spouse.currentAge),/62 to 70/);
  const revised = moveEvent(inputs,list.find(e=>e.label==='One-time expense').edit,2045);
  assert.equal(revised.couple.shared.expenseYear,2045);
  assert.equal(shared.expenseYear,2030);
});

test('derived timeline milestones reflect actual conversions and required withdrawals', () => {
  const inputs = plan({conversionMid:10000,balance401k:1000000});
  const projection = simulatePlan(inputs);
  const list = timelineEvents(inputs,projection);
  for (const [key,type,label] of [['conversion','roth','First projected Roth conversion'],['rmdAmount','rmd','First projected required withdrawal']]) {
    const event = list.find(item => item.label === label);
    assert.ok(event);
    assert.equal(event.type,type);
    assert.equal(event.year, projection.yearlyData.find(row => row[key]>0).year);
    assert.equal(event.edit,undefined);
  }
});

for (const mode of ['single','couple']) {
  test(mode + ' combined test changes only selected assumptions and survives a save round-trip', () => {
    const inputs = plan({mode});
    const before = structuredClone(inputs);
    const tests = stressOptions(inputs).map(item=>item.id);
    const {plan:changed,results} = stressTrial(inputs,tests,{retirementShockRate:-24.5, inflation:4.25, extension:4,careCost:85000,expenseAmount:50000,expenseYear:2050});
    const shared = mode === 'couple' ? changed.couple.shared : changed;
    assert.equal(shared.retirementShockRate,-.245);
    assert.equal(shared.inflation,.0425);
    assert.equal(shared.expenseYear,2050);
    assert.equal(shared.ssReductionRate,.2);
    assert.equal(results.yearlyData.at(-1).year,simulatePlan(inputs).yearlyData.at(-1).year+4);
    const restored = normalizeInputs(JSON.parse(JSON.stringify(changed)));
    assert.deepEqual(simulatePlan(restored).yearlyData.map(r=>r.total),results.yearlyData.map(r=>r.total));
    assert.deepEqual(inputs,before);
  });

  test(mode + ' crash affects the first retirement year, keeps market overrides separate and is reversible', () => {
    const inputs = plan({mode});
    const baseline = simulatePlan(inputs);
    const {plan:changed,results} = stressTrial(inputs,['crash']);
    const first = baseline.yearlyData.findIndex(row=>row.phase!=='accumulation');
    assert.equal(results.yearlyData[first-1].total,baseline.yearlyData[first-1].total);
    assert.ok(results.yearlyData[first].total < baseline.yearlyData[first].total);
    const options = {yearlyReturns:Array(125).fill(.05)};
    assert.deepEqual(simulatePlan(inputs,options).summary,simulatePlan(changed,options).summary);
    assert.deepEqual(clearShock(changed),inputs);
    assert.deepEqual(simulatePlan(clearShock(changed)).summary,baseline.summary);
  });
}

test('stress controls reject blanks, invalid return ranges and unsupported dates', () => {
  const inputs = plan();
  assert.throws(()=>stressedPlan(inputs,['crash'],{retirementShockRate:10}),/return/);
  assert.throws(()=>stressedPlan(inputs,['life'],{extension:40}),/Additional/);
  assert.throws(()=>stressedPlan(inputs,['expense'],{expenseAmount:50000,expenseYear:2022}),/Year of bill/);
  assert.throws(()=>stressedPlan(inputs,['care'],{careCost:85000,careYears:''}),/Years of care/);
  assert.deepEqual(stressedPlan(inputs,[],{expenseYear:2045}),inputs);
});

test('real amounts discount unpaid cash flows from the start of each year and savings from year end', () => {
  const inputs = plan({inflation:.04, balanceTaxable:5000000});
  const result = simulatePlan(inputs);
  const actual = stressFigures(result,inputs,true);
  const nominal = stressFigures(result,inputs,false);
  assert.equal(actual.total, nominal.total/(1.04**result.yearlyData.length));
  const short = plan({inflation:.04,baseExpenses:300000});
  const failure = simulatePlan(short);
  const totals = stressFigures(failure,short,true);
  assert.ok(totals.firstGap && totals.unpaid>0);
  assert.equal(totals.unpaid,failure.yearlyData.reduce((sum,r,i)=>sum + (r.unmetCashFlow||0)/1.04**i,0));
});

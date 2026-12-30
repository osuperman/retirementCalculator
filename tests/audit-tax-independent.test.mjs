// External schedules, worked examples and limits are documented in docs/audit/tax.md.
// Only actual results come from planner code. Fixtures provide empty plans.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adjustedSocialSecurityBenefit, employeeFica, fedLtcgTax, fedOrdinaryTax,
  fullRetirementAgeForBirthYear, getContributionLimits, inheritedRmdRequirement,
  nyStateTax, rmdDivisor, rmdStartAgeForBirthYear, simulate, simulateCouple,
  singleLifeDivisor, taxableSocialSecurity, totalTax,
} from '../src/finance/engine.js';
import { catchupSplit, socialSecurityPaid } from '../src/finance/policy.js';
import { extraSaving } from '../src/finance/accountRules.js';
import { charitableGift, monthlyBudget } from '../src/finance/schedule.js';
import { zero, couple } from './fixtures.mjs';

function check(actual, expected, label = '', tolerance = .005) {
  assert.ok(Math.abs(actual - expected) <= tolerance,
    label + ' expected ' + expected + ', actual ' + actual);
}

// IRS tables 1 and 3. Each pair is a break and the published dollar tax at the break.
// Use the IRS base-tax method rather than reconstructing the app's bracket loop.
const schedules = [
  [2025,'single',15750,48350,533400,[[11925,1192.5],[48475,5578.5],[103350,17651],[197300,40199],[250525,57231],[626350,188769.75]]],
  [2025,'mfj',31500,96700,600050,[[23850,2385],[96950,11157],[206700,35302],[394600,80398],[501050,114462],[751600,202154.5]]],
  [2026,'single',16100,49450,545500,[[12400,1240],[50400,5800],[105700,17966],[201775,41024],[256225,58448],[640600,192979.25]]],
  [2026,'mfj',32200,98900,613700,[[24800,2480],[100800,11600],[211400,35932],[403550,82048],[512450,116896],[768700,206583.5]]],
  [2027,'single',16600,51050,563200,[[12800,1280],[52025,5987],[109125,18549],[208325,42357],[264550,60349],[661375,199237.75]]],
  [2027,'mfj',33200,102100,633600,[[25600,2560],[104050,11974],[218250,37098],[416650,84714],[529100,120698],[793650,213290.5]]],
];
for (const [year, status, standard, zeroTop, midTop, breaks] of schedules) {
  test('TX01 ordinary tax, standard deduction and capital gain thresholds ' + year + ' ' + status, () => {
    const rates = [.10,.12,.22,.24,.32,.35,.37];
    for (const [index, [edge, base]] of breaks.entries()) {
      for (const change of [-1,0,1]) {
        const expected = base + change * rates[index + Number(change > 0)];
        const label = 'taxable ' + (edge + change);
        check(fedOrdinaryTax(edge + change, year, .08, status), expected, label);
        check(totalTax(standard + edge + change, 0, year, 0, .08, 0, 0, 0, status, 0, 0), expected, label);
      }
    }
    for (const [gain, expectedLow, expectedHigh] of [[99,0,14.85],[100,0,15],[101,.15,15.20]]) {
      check(fedLtcgTax(gain, zeroTop - 100, year, 0, status), expectedLow);
      check(fedLtcgTax(gain, midTop - 100, year, 0, status), expectedHigh);
    }
  });
}

test('TX02 2026 enhanced senior deduction phase-out and unused standard deduction', () => {
  // Single $100k, $16,100 + $2,050 + $4,500 deductions, taxable $77,350.
  check(totalTax(100000,0,2026,0,0,0,0,1,'single',0,0), 5800 + .22 * 26950);
  // Two seniors $200k, $32,200 + $3,300 + 2 x $3,000, taxable $158,500.
  check(totalTax(200000,0,2026,0,0,0,0,2,'mfj',0,0), 11600 + .22 * 57700);
  // $66,550 pure gains leaves $50,450 taxable after standard deduction.
  check(totalTax(0,66550,2026,0,0,0,0,0,'single',0,0),150);
});

test('TX03 NIIT uses the smaller of investment income and excess MAGI', () => {
  for (const [status, income, gains, interest, expected] of [
    ['single',195000,5000,5000,0], ['single',195000,15000,5000,380],
    ['mfj',270000,5000,5000,380], ['mfj',275000,0,0,0],
  ]) {
    const result = {};
    totalTax(income,gains,2026,0,0,0,0,0,status,interest,0,result);
    check(result.investmentTax,expected);
  }
});

test('TX04 New York 2026 rate schedule and ordinary recapture', () => {
  // IT-201-I line 39 and Worksheets 1 and 7. State schedule bases round to dollars.
  check(nyStateTax(80000,2026,0,'single'), 586 + .054 * (72000 - 13900), 'single', 1);
  check(nyStateTax(100000,2026,0,'mfj'), 1174 + .054 * (83950 - 27900), 'joint', 1);
  check(nyStateTax(160000,2026,0,'single'), .059 * 152000);
  check(nyStateTax(160000,2026,0,'mfj'), .054 * 143950);
});

test('TX05 New York worksheet 11 applies immediately above $25 million NYAGI',
  () => {
    check(nyStateTax(25010000,2026,0,'single'),2725218);
  });

test('TX06 employee payroll base and additional Medicare tax', () => {
  for (const [year, wageBase, maxTax] of [[2025,176100,10918.20],[2026,184500,11439],[2027,192300,11922.60]]) {
    for (const offset of [-1,0,1]) {
      check(employeeFica(wageBase + offset, year), maxTax + Math.min(0,offset)*.062 + (wageBase + offset)*.0145);
    }
  }
  const plan = {...zero,filingStatus:'single',salaryIncome:300000,retirementAge:61,planThroughAge:61};
  check(simulate(plan).yearlyData[0].ficaTax,11439 + 4350 + 900);
});

test('TX07 qualifying surviving spouse has a $200,000 Additional Medicare threshold',
  () => {
    const plan = couple(
      {currentAge:52,retirementAge:54,planThroughAge:54,salaryIncome:240000},
      {currentAge:48,retirementAge:48,planThroughAge:50,deathYear:2025,spouseInheritance:'own'},
      {projectionStartYear:2025,qualifyingSurvivingSpouse:true});
    check(simulateCouple(plan).yearlyData[1].ficaTax,11439 + 3480 + 360);
  });

test('TX08 taxable Social Security thresholds, second tier and cap', () => {
  for (const [status, other, taxable] of [
    ['single',15000,0],['single',15002,1],['single',24000,4500],['single',26000,6200],
    ['mfj',22000,0],['mfj',22002,1],['mfj',34000,6000],['mfj',36000,7700],['mfj',90000,17000],
  ]) check(taxableSocialSecurity(20000,other,status),taxable);
});

test('TX09 worker claiming adjustments and annual earnings tests', () => {
  check(fullRetirementAgeForBirthYear(1959)*12,802);
  check(fullRetirementAgeForBirthYear(1960)*12,804);
  for (const [age, expected] of [[62,16800],[63,18000],[64,19200],[67,24000],[70,29760],[71,29760]]) {
    check(adjustedSocialSecurityBenefit(24000,age,67),expected);
  }
  for (const [year, low, high] of [[2025,23400,62160],[2026,24480,65160],[2027,25560,67920]]) {
    const person = {ssAge:62,ssBirthMonth:7,ssClaimMonth:8};
    const paid = (age, wages) => socialSecurityPaid(person,age,year,67,24000,wages,0,{withheldMonths:0});
    check(paid(64,low).paid,24000);
    check(paid(64,low+2).paid,23999);
    check(paid(67,2*(high+3)).testAmount,1);
    check(paid(68,300000).paid,24000);
  }
});

function earningsPlan(salaryIncome) {
  return couple(
    {currentAge:64,retirementAge:65,planThroughAge:65,ssIncome:24000,
      ssAge:63,ssBirthMonth:1,ssClaimMonth:1,salaryIncome},
    {currentAge:68,retirementAge:68,planThroughAge:69,ssIncome:0,
      ssAge:67,ssBirthMonth:1,ssClaimMonth:1,salaryIncome:0},
    {projectionStartYear:2026,ssCola:0});
}
test('TX10 household keeps both checks when earnings are within the exemption', () => {
  check(simulateCouple(earningsPlan(24480)).yearlyData[0].ss,18000 + 12000);
});
test('TX11 worker excess earnings can withhold the whole spousal benefit',
  () => {
    // Annual deduction $37,760 exceeds the $30,000 family benefit. No other record.
    check(simulateCouple(earningsPlan(100000)).yearlyData[0].ss,0);
  });

test('TX12 owner and beneficiary distribution divisors and final-year deadline', () => {
  for (const [born, age] of [[1950,72],[1951,73],[1958,73],[1960,75]]) {
    assert.equal(rmdStartAgeForBirthYear(born),age);
  }
  const divisors = [
    27.4,26.5,25.5,24.6,23.7,22.9,22.0,21.1,20.2,19.4,18.5,17.7,16.8,16.0,15.2,
    14.4,13.7,12.9,12.2,11.5,10.8,10.1,9.5,8.9,8.4,7.8,7.3,6.8,6.4,6,5.6,5.2,
    4.9,4.6,4.3,4.1,3.9,3.7,3.5,3.4,3.3,3.1,3,2.9,2.8,2.7,2.5,2.3,2,
  ];
  divisors.forEach((factor, index) => assert.equal(rmdDivisor(72+index),factor));
  for (const [age, divisor] of [[18,67],[35,50.5],[60,27.1],[75,14.8],[90,5.7],[120,1]]) {
    assert.equal(singleLifeDivisor(age),divisor);
  }
  const inherited = {age:60,balance:271000,deathYear:2025,deceasedBirthYear:1940,
    relationship:'nonSpouse',payoutRule:'tenYear'};
  check(inheritedRmdRequirement({...inherited,year:2026}),10000);
  check(inheritedRmdRequirement({...inherited,year:2026,ownerRmdStatus:'beforeRbd'}),0);
  check(inheritedRmdRequirement({...inherited,year:2035,age:69}),271000);
  const owner = {...zero,currentAge:73,retirementAge:73,planThroughAge:73,
    balanceTradIra:265000,rmdStartAge:73,filingStatus:'single'};
  check(simulate(owner).yearlyData[0].fromIra,10000);
});

test('TX13 401(k), HSA, IRA and qualified charitable distribution limits', () => {
  for (const [year, base, normal, enhanced, self, family, ira, gift] of [
    [2025,23500,7500,11250,4300,8550,8000,108000],
    [2026,24500,8000,11250,4400,8750,8600,111000],
    [2027,25500,8500,11750,4500,9000,8600,114000],
  ]) {
    for (const [age, extra] of [[49,0],[50,normal],[59,normal],[60,enhanced],[63,enhanced],[64,normal]]) {
      assert.equal(getContributionLimits(age,year).k401Employee,base + extra);
    }
    assert.equal(getContributionLimits(54,year,0,1).hsa,self);
    assert.equal(getContributionLimits(55,year,0,2).hsa,family + 1000);
    const deposits = extraSaving({contribTradIra:4000,contribRothIra:8000,iraRothEligible:true},
      50,year,1,1,75000,{applied401k:0,appliedHsa:0,fica:5737.50},0);
    assert.equal(deposits.roth, ira - 4000);
    assert.equal(charitableGift({},73,150000,125000,year),gift);
  }
  for (const [year, threshold, base] of [[2026,150000,24500],[2027,155000,25500]]) {
    for (const [delta, roth] of [[-1,0],[0,0],[1,1000]]) {
      const person = {priorEmployerWages:threshold + delta,rothCatchupAvailable:true};
      assert.equal(catchupSplit(person,55,year,base+1000,0,base).roth,roth);
    }
  }
});
test('TX14 employer deposits cannot use the employee catch-up allowance',
  () => {
    const plan = {...zero,currentAge:60,retirementAge:61,planThroughAge:61,salaryIncome:360000,
      contrib401k:0,contribMatch:80000,filingStatus:'single'};
    check(simulate(plan).yearlyData[0].contributionMatchApplied,72000);
  });

test('TX05 both New York schedules change at NYAGI above $25 million', () => {
  for (const [status,deduction] of [['single',8000],['mfj',16050]]) {
    for (const income of [24999999,25000000,25000001,25050000]) {
      check(nyStateTax(income,2026,0,status),(income-deduction)*(income>25000000 ? .109 : .103));
    }
    check(nyStateTax(25010000,2033,0,status),(25010000-deduction)*.0882);
  }
});

test('TX07 payroll thresholds in the death year, during work and after retirement', () => {
  for (const retirementAge of [48,56]) {
    const worker = {currentAge:52,retirementAge:56,planThroughAge:56,salaryIncome:240000};
    const other = {currentAge:48,retirementAge,planThroughAge:56,deathYear:2025,spouseInheritance:'own'};
    for (const pair of [[worker,other],[other,worker]]) {
      const results = simulateCouple(couple(...pair,{projectionStartYear:2025,qualifyingSurvivingSpouse:true}));
      const rows = results.yearlyData;
      assert.deepEqual(rows.slice(0,4).map(row=>row.filingStatus),['mfj','mfj','mfj','single']);
      // Accumulation stores $10,918.20 + $3,480 to the cent. Retirement rows round dollars.
      check(rows[0].ficaTax,retirementAge===48 ? 14398 : 14398.20);
      check(rows[1].ficaTax,15279);
    }
  }
});

test('TX11 partial family withholding, two workers and grace months in either order', () => {
  const base = earningsPlan(27480);
  for (const reverse of [false,true]) {
    const project = (p,s) => simulateCouple(couple(reverse?s:p,reverse?p:s,base.shared)).yearlyData[0];
    const worker = reverse?'spouse':'primary', partner = reverse?'primary':'spouse';
    const row = project(base.primary,base.spouse);
    // $1,500 deduction leaves $1,000 in January, split 2:1 before rounding.
    check(row.ss,28500);
    check(row.ownerDetails[worker].ss,16500 + 2000/3);
    check(row.ownerDetails[partner].ss,11000 + 1000/3);
    // The worker's excess cannot touch the other person's $6,000 own record.
    const dual = project({...base.primary,salaryIncome:100000},{...base.spouse,ssIncome:6000,
      ssAge:66,ssClaimMonth:9});
    check(dual.ss,6000);
    check(dual.ownerDetails[partner].benefits.withheld,6000);
    // Both are 64 and claimed at 63. $18,000 worker + $8,400 spouse
    // (36 months at 25/36% and 12 months at 5/12% give a 30% reduction).
    const both = project({...base.primary,salaryIncome:28880},
      {...base.primary,ssIncome:0,salaryIncome:25880});
    check(both.ss,23500); // $26,400 less $2,200 on worker record and $700 on auxiliary.
    check(both.ownerDetails[partner].ss,7000);
    const grace = project({...base.primary,ssAge:64,ssClaimMonth:7,salaryIncome:100000,
      ssMonthlyEarnings:{2026:[20000,20000,20000,20000,20000,0,0,0,0,0,0,0]}},base.spouse);
    check(grace.ss,16000); // Six months of $20,000 own and $12,000 auxiliary, no July–December pay.
  }
});

test('TX11 work credits follow the affected record into full retirement age', () => {
  const p = {...earningsPlan(34480).primary,planThroughAge:67};
  // $5,000 holds back the first two family checks. Claiming 48 months early
  // with two credit months leaves 36 months at 5/9% plus 10 at 5/12%.
  const rows = simulateCouple(couple(p,earningsPlan(0).spouse)).yearlyData;
  check(rows[0].ss,25000);
  check(rows[3].ownerDetails.primary.ss,18200);
  check(rows[3].ownerDetails.spouse.ss,12000);
});

test('TX14 2026 contribution room excludes unused catch-ups at all ages', () => {
  for (const [age,employee,employer,accepted] of [
    [49,0,80000,72000],[50,0,72000,72000],[60,0,72001,72000],
    [60,12000,65000,65000],[60,24500,47500,47500],
    [60,25750,65000,57500],[60,35750,65000,47500],[64,32500,1000,1000],
  ]) {
    const plan = {...zero,currentAge:age,retirementAge:age+1,planThroughAge:age+1,
      salaryIncome:360000,contrib401k:employee,contribMatch:employer,priorEmployerWages:120000};
    const single = simulate(plan).yearlyData[0];
    check(single.contributionMatchApplied,accepted);
    check(single.k401,accepted+employee);
    const joint = simulateCouple(couple(plan,plan)).yearlyData[0];
    check(joint.k401,2*(accepted+employee));
  }
});

test('TX14 the combined annual limit can itself make employee dollars catch-ups', () => {
  // Eligible employee deferrals above either statutory limit count as
  // catch-ups. $65,000 of employer money leaves $7,000 of regular room.
  const plan = {...zero,retirementAge:61,planThroughAge:61,salaryIncome:360000,
    contrib401k:12000,contribMatch:65000,priorEmployerWages:200000,rothCatchupAvailable:true};
  const row = simulate(plan).yearlyData[0];
  check(row.contributionRoth401kApplied,5000);
  check(row.taxableWages,353000);
  check(row.contributionMatchApplied,65000);
  check(row.k401,72000);
  check(row.roth401k,5000);
  const joint = simulateCouple(couple(plan,plan)).yearlyData[0];
  check(joint.ownerDetails.primary.contributionRoth401kApplied,5000);
  check(joint.ownerDetails.spouse.contributionRoth401kApplied,5000);
});

function survivorCase(reverse, changes = {}) {
  // Both born in January 1958, claiming at FRA in September 2024.
  const first = {currentAge:68,retirementAge:68,planThroughAge:69,ssIncome:36000,
    ssAge:66,ssClaimMonth:9,deathYear:2026,deathMonth:6,spouseInheritance:'own',
    pensionIncome:24000,pensionStartAge:66,pensionNyExempt:true,pensionSurvivorFraction:.5,
    balance401k:50000,balanceTradIra:25000,tradIraBasis:5000,balanceRoth:5000,rothBasis:5000,balanceHsa:11000};
  const last = {currentAge:68,retirementAge:68,planThroughAge:69,ssIncome:12000,ssAge:66,
    ssClaimMonth:9,survivorSsAnnual:36000,pensionIncome:48000,pensionStartAge:66,pensionNyExempt:true,
    balanceTradIra:8000,tradIraBasis:3000,balanceRoth:7000,rothBasis:7000,balanceHsa:4000};
  return couple(reverse?last:first,reverse?first:last,{
    balanceTaxable:100000,taxableBasisPct:.4,stepUpShare:.5,ssCola:0,
    survivorBaseExpenses:0,historicalMagi:{2024:0,2025:0},...changes});
}

for (const reverse of [false,true]) {
  const survivor = reverse?'primary':'spouse';
  test('TX15 monthly transition, transfer, basis and taxes for surviving '+survivor, () => {
    const plan = survivorCase(reverse);
    const [death,next] = simulateCouple(plan).yearlyData;
    const monthly = row=>monthlyBudget(row,plan.shared,{couple:plan}).map(m=>m.income);
    // January–May $4,500 Social Security and $6,000 pensions. June is
    // the survivor's first $3,000 Social Security and last full pension month.
    assert.deepEqual(monthly(death),[10500,10500,10500,10500,10500,9000,8000,8000,8000,8000,8000,8000]);
    assert.deepEqual(monthly(next),Array(12).fill(8000));
    const b = death.ownerDetails[survivor].benefits;
    assert.deepEqual([b.own,b.spousal,b.survivor],[12000,2500,14000]);
    assert.deepEqual([death.filingStatus,death.ss,death.pension,death.taxableSs,death.magi],
      ['mfj',43500,66000,36975,102975]);
    assert.deepEqual([next.filingStatus,next.ss,next.pension,next.taxableSs,next.magi],
      ['single',36000,60000,30600,90600]);
    check(death.tax,6161); // $2,480 + 12% of $30,675
    check(next.tax,9245.42); // $5,987 + 22% of $14,811
    assert.deepEqual([death.cash,next.cash,death.total,next.total],[103339,190094,313339,400094]);
    assert.deepEqual([death.taxableBasisEnd,next.taxableBasisEnd],[40000,70000]);
    assert.deepEqual([next.k401,next.tradIra,next.iraBasis,next.roth,next.hsa],[0,83000,8000,12000,15000]);
    assert.deepEqual(next.iraOwners.find(x=>x.owner===survivor),{owner:survivor,balance:83000,basis:8000});
    const unchanged = simulateCouple(survivorCase(reverse,{stepUpShare:0})).yearlyData[1];
    check(unchanged.taxableBasisEnd,40000);
    check(unchanged.total,400094);
  });
  test('TX16 joint tax rates and individual senior phaseout for qualifying '+survivor, () => {
    const rows = simulateCouple(survivorCase(reverse,{qualifyingSurvivingSpouse:true})).yearlyData;
    check(rows[0].tax,6161);
    // $90,600 AGI less $33,200, $1,700 and ($6,000 - 6% of $15,600).
    check(rows[1].ordinaryAfterDeduction,50636);
    check(rows[1].tax,5564.32);
  });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { zero, couple } from './fixtures.mjs';
import { simulatePlan, normalizeInputs, parseSettingsText } from '../src/finance/engine.js';
import { estateReport, estateDefaults } from '../src/finance/estate.js';
import { mortgageYear } from '../src/finance/propertyDebt.js';
import { loanTimeline } from '../src/finance/loanSchedule.js';
import { monthlyBudget } from '../src/finance/schedule.js';
import { newInheritance } from '../src/finance/inheritances.js';
import { retirementReport, reportCsv } from '../src/ui/retirementReport.js';
import { reportSeries } from '../src/ui/reportView.js';
import { stressTrial } from '../src/ui/stressModel.js';

const near = (a,b,tolerance=.005) => assert.ok(Math.abs(a-b)<=tolerance, a+' expected '+b+' within '+tolerance);
const project = input => {
  const result=simulatePlan(input);
  assert.equal(result.summary.calculationValid,true,JSON.stringify(result.summary.modelNotices));
  assert.ok(result.yearlyData.length);
  return result;
};
const joint = (primary,spouse,shared) => ({mode:'couple', couple:couple(primary,spouse,shared)});

test('HH01 Cash flows use beginning prices and closing balances in both modes, complete import, chart and CSV',()=>{
  const base={...zero, balanceCash:120000,baseExpenses:12000,cashReturn:.01,inflation:.05,planThroughAge:62};
  // Start with 120,000, spend 12,000, earn 1% on 108,000. Then spend
  // 12,600 and 13,230. Interest under the deductions. No tax or wages.
  for (const raw of [base,joint({planThroughAge:62},{planThroughAge:62},base)]) {
    const parsed=parseSettingsText('Scenario data v2: '+JSON.stringify(raw));
    assert.equal(parsed.completeScenario,true);
    for (const inputs of [normalizeInputs(raw),parsed.updates]) {
      const results=project(inputs);
      assert.deepEqual(results.yearlyData.map(r=>[r.spending,r.fromCash,r.tax,r.total]),
        [[12000,12000,0,109080],[12600,12600,0,97445],[13230,13230,0,85057]]);
      near(results.summary.year1WithdrawalRate,.10,1e-12);
      for(const real of [true,false]){
        const report=retirementReport({inputs,results,real},{sections:['assets','spending','outlook'],from:2026,to:2028});
        const closing=real?Math.round(85057/1.05**3):85057;
        for (const block of report.blocks) {
          const final=reportSeries(block).data.at(-1);
          assert.equal(final['Year-end portfolio value'],closing);
          if (block.key==='spending') assert.equal(final.Spending,real?12000:13230);
        }
        assert.ok(reportCsv(report).includes(String(closing)));
      }
    }
  }
});

test('HH02 Conservation across 96 zero-return plans and 960 years, including shortfalls and transfers',()=>{
  // Reconcile cash uses and sources independently of asset location.
  // A balance difference can contain two rounded endpoints plus fractional
  // pay, incremental tax or shortfall rounding. No separate debt in this grid.
  let years=0;
  for(const partner of [false,true]) for(const salaryIncome of [0,70000])
  for(const baseExpenses of [0,10000,80000]) for(const retirementMonth of [1,7])
  for(const amount of [0,100000]) for(const pensionIncome of [0,5000]){
    const p={...zero,retirementAge:61,planThroughAge:69,salaryIncome,retirementMonth,
      contrib401k:salaryIncome?6000:0,contribMatch:salaryIncome?1500:0,workingExpenses:10000,
      balanceCash:amount,balanceTaxable:amount,balance401k:amount,balanceTradIra:amount,
      balanceRoth:amount,baseExpenses,conversionMid:14000,ssIncome:24000,ssAge:67,pensionIncome,
      pensionStartAge:61,healthcarePre65:4000,healthcarePost65:2000};
    const plan=partner?joint(p,{retirementAge:63,planThroughAge:69},p):p;
    const result=project(plan);
    let last=5*amount;
    for(const r of result.yearlyData){
      const owners=partner?Object.values(r.ownerDetails):[r];
      const saving=owners.reduce((sum,a)=>sum+a.contribution401kApplied+a.contributionMatchApplied,0);
      const expected=last+r.wages+r.partTime+r.ss+r.pension-r.spending-r.tax+r.unmetCashFlow+saving;
      near(r.total,expected,2);
      near(r.total,r.cash+r.taxable+r.tradIra+r.k401+r.roth,3);
      near(r.grossWithdrawal,r.fromCash+r.fromTaxable+r.from401k+r.fromIra+r.fromRoth,3);
      last=r.total;
      years++;
    }
  }
  assert.equal(years,960);
});

test('HH03 CFPB fixed-rate example. Check every monthly closing principal by iterative accounting',()=>{
  // Solve for constant payment by bisection on the last balance, not the annuity formula.
  for(const [balance,apr,months] of [[100000,.04,360],[18000,0,18],[10000,.12,13],[85000,.051,1]]) {
    let low=0,high=balance*2;
    for(let i=0;i<70;i++){
      const mid=(low+high)/2;
      let debt=balance;
      for(let m=0;m<months;m++) debt+=debt*apr/12-mid;
      if(debt>0) low=mid; else high=mid;
    }
    if(months===360) assert.equal(Math.round(high),477);
    const [loan]=loanTimeline({debts:[{balance,apr,months,startYear:null,kind:'Car loan'}]},2026);
    let debt=balance;
    for(let m=0;m<months;m++){
      debt+=debt*apr/12-high;
      const home=mortgageYear(balance,apr,months,m,1);
      near(home.payment,high);
      near(home.remaining,debt);
      near(loan.months[m].remaining,debt);
      near(loan.months[m].payment,high);
    }
  }
});

test('HH04 Additional home down payment, rent, principal, ownership costs and January sale settle once',()=>{
  const home={name:'Rental',value:100000,growth:.1,balance:60000,apr:0,months:60,
    startYear:2026,annualRent:18000,annualCosts:3000,saleYear:2027,saleCostRate:.05};
  const plan={...zero,balanceCash:100000,planThroughAge:61,propertyDebt:{properties:[home],debts:[]}};
  const [first,second]=project(plan).yearlyData;
  assert.equal(first.total,63000); // 100 + 18 - 40 - 12 - 3, in thousands
  near(first.schedule.additional.equity,62000); // 110 - 48
  near(second.schedule.additional.sale,56500); // 110 x .95 - 48
  assert.equal(second.total,119500);
  assert.equal(second.spending,0);
  assert.equal(second.schedule.additional.equity,0);
});

test('HH05 July pension and retirement, two years of part-time pay, September event and annual shortfalls',()=>{
  const p={...zero,retirementMonth:7,planThroughAge:62,pensionIncome:2400,pensionStartAge:60,
    baseExpenses:12000,workingExpenses:0,partTimeYears:2,partTimeIncome:1200,expenseYear:2026,expenseMonth:9,expenseAmount:800};
  const r=project(p);
  assert.deepEqual(r.yearlyData.map(y=>[y.pension,y.partTimeGross,y.spending]),[[1200,600,6800],[2400,1200,12000],[2400,600,12000]]);
  const monthly=monthlyBudget(r.yearlyData[0],p);
  near(monthly[8].expenses-monthly[7].expenses,800);
  assert.equal(r.summary.depleted,true);
  near(r.summary.totalUnmetCashFlow,30800-6000-2400*(1-.0765),2);
});

test('HH06 Debt payoff, split inheritances and reserve do not create spendable dollars twice',()=>{
  const gift={...newInheritance('cash'),date:'2026-01-01',amount:40000,share:25};
  const p={...zero,balanceCash:10000,creditCardDebt:4000,baseExpenses:12000,cashReserveFloor:5000,
    cashStrategy:'preserveReserve',inheritances:[gift]};
  for(const [override,expected] of [[{},[11000,5000,1000]],[{allowReserveAsLastResort:true},[12000,4000,0]],
    [{inheritances:[{...gift,date:'2026-01-02'}]},[1000,15000,11000]]]){
    const r=project({...p,...override}).yearlyData[0];
    assert.equal(r.debtPayment,4000);
    assert.deepEqual([r.fromCash,r.total,r.unmetCashFlow],expected);
  }
});

test('HH07 Nominal and real estate, charity, costs, beneficiary shares and downside',()=>{
  const plan={...zero,balanceCash:50000,balance401k:50000,inflation:.1,
    estatePlan:{...estateDefaults(),exitRate:20,homeValue:100000,homeGrowth:10,costs:10000,
      feeRate:2,charity:5000,beneficiaries:[{label:'A',percent:40}]}};
  for(const real of [false,true]){
    const e=estateReport(plan,project(plan),real).last;
    const divisor=real?1.1:1;
    // 90k after tax plus 110k home less 11k fixed, 4k fees and 5.5k gift.
    near(e.available,179500/divisor);
    near(e.allocations[0].amount,71800/divisor);
    near(e.unallocated,107700/divisor);
    near(e.downside,171660/divisor);
  }
});

test('HH08 A loss on one spouse’s after-tax IRA cannot shelter the other owner’s IRA',()=>{
  const outputs=[];
  for(const [first,second] of [[50000,50000],[100000,0],[0,100000]]){
    const p=joint({balanceTradIra:100000,tradIraBasis:first},{balanceTradIra:100000,tradIraBasis:second},
      {postReturn:-.5,estatePlan:{...estateDefaults(),exitRate:22,target:95000}});
    const e=estateReport(p,project(p),false).last;
    outputs.push([e.deferredTax,e.available,e.goalsMet]);
  }
  assert.deepEqual(outputs,[[0,100000,true],[11000,89000,false],[11000,89000,false]]);
});

test('HH09 Return and fee compound once, transfers conserve wealth, cash is separate',()=>{
  for (const postReturn of [.1,0,-.5,-.99]) {
    const p={...zero,balanceCash:10000,balance401k:8000,balanceTradIra:2000,balanceRoth:5000,
      conversionMid:4000,postReturn,cashReturn:.02,investmentFee:.01};
    const row=project(p).yearlyData[0];
    assert.equal(row.conversion,4000);
    assert.equal(row.tax,0);
    assert.equal(row.total,Math.round(10200+15000*(1+postReturn)*.99));
  }
});

test('HH10 The same accepted 100% investment loss must wipe out investments in either mode',
  ()=>{
  const investments={balance401k:8000,balanceTradIra:2000,balanceRoth:5000};
  const shared={balanceCash:10000,cashReturn:.02,investmentFee:.01};
  const balances=[{...zero,...investments,...shared},joint(investments,{},shared)]
    .map(p=>stressTrial(p,['returns'],{postReturn:-100}).results.summary.portfolioAtEnd);
  assert.deepEqual(balances,[10200,10200]);
});

test('HH10 Working and retired balances respect losses through 100% with a flat control',()=>{
  for (const retirementAge of [60,61]) for(const rate of [-1,-.995,0]){
    const personal={balance401k:8000,balanceTradIra:2000,retirementAge,planThroughAge:61};
    const shared={balanceCash:20000,cashReturn:rate,preReturn:rate,postReturn:rate};
    for(const p of [{...zero,...personal,...shared},joint(personal,{retirementAge,planThroughAge:61},shared)]){
      const [first]=project(p).yearlyData;
      near(first.total,30000*(1+rate));
    }
  }
});

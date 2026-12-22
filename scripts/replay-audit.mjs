// Synthetic 2026 audit fixtures. Run with node scripts/replay-audit.mjs.
import assert from 'node:assert/strict';
import {zero} from '../tests/fixtures.mjs';
import {simulatePlan, runMonteCarlo} from '../src/finance/engine.js';

const reference = {...zero, currentAge:55, retirementAge:62, planThroughAge:95,  salaryIncome:110000, contrib401k:18000, contribMatch:4000, balanceCash:50000, balanceTaxable:200000, balance401k:700000, balanceTradIra:50000, balanceRoth:100000, rothBasis:60000, baseExpenses:55000, healthcarePre65:12000, healthcarePost65:8000, preReturn:.06, postReturn:.05, cashReturn:.02, inflation:.025, ssIncome:30000, ssAge:67, portfolioVolatility:.12, flexibleSpending:false, conversionBridge:0, conversionMid:0, conversionFinal:0, inheritanceYear:2046, inheritanceAmount:100000, pensionIncome:6000, pensionStartAge:65, pensionCola:.02};
const changes = [
  ["Reference", {}],
  ["Retire 55", {retirementAge:55}],
  ["Retire 60", {retirementAge:60}],
  ["Retire 65", {retirementAge:65}],
  ["Retire 70", {retirementAge:70}],
  ["Through 100", {planThroughAge:100}],
  ["Through 105", {planThroughAge:105}],
  ["Through 110", {planThroughAge:110}],
  ["Spend +10%", {baseExpenses:60500}],
  ["Spend -10%", {baseExpenses:49500}],
  ["Return -1pp", {postReturn:.04}],
  ["Return +1pp", {postReturn:.06}],
  ["CPI 0%", {inflation:0}],
  ["CPI -1%", {inflation:-.01}],
  ["CPI 4%", {inflation:.04}],
  ["CPI 8%", {inflation:.08}],
  ["Medical 6%", {healthInflation:.06}],
  ["Move 0%", {moveYear:2033, destinationRate:0}],
  ["Move 8%", {moveYear:2033, destinationRate:.08}],
  ["No SS", {ssIncome:0}],
  ["No pension", {pensionIncome:0}],
  ["SS -20%", {ssIncome:24000}],
  ["No inheritance", {includeInheritance:false}],
  ["Half inheritance", {inheritanceAmount:50000}],
  ["10y delay", {inheritanceYear:2056}],
  ["Fee 1%", {investmentFee:.01}],
  ["Care", {careYear:2056, careCost:100000, careYears:3}],
  ["Emergency", {expenseYear:2034, expenseAmount:100000}],
  ["Conversion", {conversionMid:150000, conversionFinal:150000}],
  ["Combined", {careYear:2056, careCost:100000, careYears:3, includeInheritance:false, ssIncome:24000, inflation:.04}],
  ["Zero returns", {preReturn:0, postReturn:0, cashReturn:0, portfolioVolatility:0}],
  ["Negative returns", {postReturn:-.03, portfolioVolatility:0}],
  ["No savings", {balanceCash:0, balance401k:0, balanceRoth:0, balanceTradIra:0, balanceTaxable:0, contrib401k:0, contribMatch:0}],
  ["Large", {balanceTaxable:50000000}],
  ["Debt", {creditCardDebt:1500000, creditCardApr:.15}],
  ["Surplus", {pensionIncome:150000}],
];

function run(name,inputs,settings={}) {
  const steady = simulatePlan(inputs);
  assert.ok(steady.yearlyData.length && steady.summary.calculationValid,name);
  const result = runMonteCarlo(inputs,500,{seed:721,...settings});
  assert.equal(result.invalidRunCount,0,name);
  assert.ok(Number.isFinite(result.finalP50),name);
  console.log(name, steady.summary.portfolioAtEnd, result.successRate, result.finalP50);
}

for (const [name, fields] of changes) run(name,{...reference,...fields});
for (const stockWeight of [.2,.6,.9]) run('Stock '+stockWeight,reference,
  {assets:true,stockWeight,stockMean:.08,stockVol:.18,bondMean:.04,bondVol:.07,
    correlation:.15,inflationVol:0,cashVol:0});

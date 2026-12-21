import { DEFAULT_INPUTS, DEFAULT_COUPLE_INPUTS } from '../src/finance/engine.js';
import { zero, couple } from './fixtures.mjs';

export const fundingCases = [
  ['default individual', DEFAULT_INPUTS],
  ['default couple', {mode:'couple',couple:DEFAULT_COUPLE_INPUTS}],
  ...['cashFirst','preserveReserve','cashLast','proportional'].flatMap(cashStrategy => [
    [cashStrategy, {...zero, currentAge:60,retirementAge:60,planThroughAge:80,ssAge:67,ssIncome:18000,
      balanceCash:200000,balanceTaxable:100000,balance401k:400000,balanceTradIra:200000,balanceRoth:100000,
      balanceHsa:30000,healthcarePost65:10000,baseExpenses:50000,cashReserveFloor:100000,cashStrategy}],
    [`couple ${cashStrategy}`, {mode:'couple',couple:couple(
      {currentAge:60,retirementAge:60,planThroughAge:80,balance401k:500000,ssAge:67,ssIncome:20000},
      {currentAge:55,retirementAge:65,planThroughAge:80,balance401k:500000,salaryIncome:60000,ssAge:62,ssIncome:15000},
      {baseExpenses:70000,balanceCash:200000,balanceTaxable:100000,cashReserveFloor:100000,cashStrategy})}],
  ]),
  ['inherited deadline', {...zero,currentAge:67,retirementAge:52,planThroughAge:68,balanceInherited:300000,
    inheritedDeathYear:2025,inheritedDeceasedBirthYear:1950,inheritedContractFinalDistributionMode:'explicitYear',
    inheritedContractFinalDistributionYear:2026,baseExpenses:60000}],
  ['reserve shortfall', {...zero,balanceCash:100000,cashStrategy:'preserveReserve',cashReserveFloor:100000,baseExpenses:20000}],
  ['reserve override', {...zero,balanceCash:100000,cashStrategy:'preserveReserve',cashReserveFloor:100000,allowReserveAsLastResort:true,baseExpenses:20000}],
  ['conversion access', {...zero,currentAge:50,retirementAge:50,planThroughAge:51,balance401k:100000,balanceRoth:100000,conversionBridge:100000,baseExpenses:20000}],
];

import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldMoneyRole, moneyRole } from '../src/ui/moneyRoles.js';
import { yearFigures } from '../src/ui/projectionView.js';

test('cash flow roles distinguish new income, withdrawing savings, conversions, bills and uncovered costs',()=>{
  for (const [role,fields] of Object.entries({
    in:['wagesAvailable','ss','pension','inheritanceAmount','netProceeds'],
    transfer:['fromTaxable','from401k','fromCash','rmdAmount','hsaWithdrawal','surplusToCash','conversion','iraConversion'],
    out:['spending','healthcarePre65','healthcarePost65','fullYearTax','irmaaSurcharge','earlyPenalty'],
    gap:['unmetCashFlow','unpaid'],
  })) {
    for(const key of fields) assert.equal(fieldMoneyRole(key,100),role,key);
  }
  for(const key of ['magi','total','cash','hsa','taxableSs','taxableHsaWithdrawal','acaSubsidy','debtBalance','unknown'])
    assert.equal(fieldMoneyRole(key,100),undefined,key);
  for(const value of [0,0.01,-22,NaN,Infinity,undefined,null,'$50'])
    assert.equal(moneyRole(value,'out'),undefined);
  assert.equal(moneyRole(32,'unknown'),undefined);
});

test('Summary and Year by year use the same roles in both dollar modes',()=>{
  const row={year:2040,wagesAvailable:100,partTime:0,pension:30,ss:20,grossWithdrawal:22,spending:180,fullYearTax:2,unmetCashFlow:10};
  for (const real of [true,false]) {
    const figures=yearFigures(row,2030,.02,real);
    assert.deepEqual(figures.map(([,value,role])=>moneyRole(value,role)),['in','transfer','out','out','gap']);
  }
});

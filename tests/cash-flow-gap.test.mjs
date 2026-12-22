import test from 'node:test';
import assert from 'node:assert/strict';
import {simulatePlan,DEFAULT_INPUTS} from '../src/finance/engine.js';
import {fundingCases} from './funding-fixtures.mjs';

// The cash flow chart stacks these fields; with the gap they must reach the need line.
test('charted income, withdrawals and unpaid gap cover each retirement year\'s need',()=>{
  let gaps=0;
  for (const [name,input] of [...fundingCases,['overspending',{...DEFAULT_INPUTS,baseExpenses:90000}]]) {
    for (const row of simulatePlan(input).yearlyData.filter(r=>r.phase!=='accumulation')) {
      const stack=['wages','partTime','ss','pension','fromCash','fromTaxable','fromInherited','from401k','fromIra','fromRoth','hsaWithdrawal','unmetCashFlow']
        .reduce((sum,key)=>sum+(row[key]||0),0);
      const need=row.spending+row.tax;
      assert.ok(stack>=need-8,`${name} ${row.year}: ${stack} < ${need}`);
      if (row.unmetCashFlow>1) { gaps++; assert.ok(Math.abs(stack-need)<=8,`${name} ${row.year}: ${stack} != ${need}`); }
    }
  }
  assert.ok(gaps>0);
});

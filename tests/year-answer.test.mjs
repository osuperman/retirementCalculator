import test from 'node:test';
import assert from 'node:assert/strict';
import {simulatePlan,DEFAULT_INPUTS,isShortfallYear} from '../src/finance/engine.js';
import {yearAnswer,yearFlow} from '../src/ui/yearAnswer.js';
import {fundingCases} from './funding-fixtures.mjs';

const money = value => '$'+Math.round(value).toLocaleString('en-US');
const total = items => items.reduce((sum,item)=>sum+item.amount,0);
const plan = simulatePlan(DEFAULT_INPUTS,{explainFunding:true});
const answer = (row,options={}) => yearAnswer(row,{money,closingMoney:money,...options});

test('money in plus any unpaid amount equals money out in every retirement year',()=>{
  for (const [name,input] of fundingCases) for (const row of simulatePlan(input,{explainFunding:true}).yearlyData) {
    if (row.phase === 'accumulation') continue;
    const {income,withdrawals,gap,out}=yearFlow(row,input.mode==='couple');
    // Items under $1 are hidden, and engine fields are rounded separately.
    assert.ok(Math.abs(total([...income,...withdrawals,...gap])-total(out))<=12,`${name} ${row.year}`);
  }
});

test('a funded year names each source and amount',()=>{
  const row=plan.yearlyData.find(item=>item.phase!=='accumulation');
  const {text,notes}=answer(row);
  assert.equal(text,`You’d need ${money(row.spending+row.tax)} this year. Your plan uses ${money(row.fromCash)} from cash and ${money(row.fromTaxable)} from your brokerage account.`);
  assert.deepEqual(notes,[]);
});

test('a shortfall year states what can be paid and what is not covered',()=>{
  const row=plan.yearlyData.find(item=>isShortfallYear(item,plan.summary));
  const {text,notes}=answer(row,{short:true});
  assert.match(text,/can pay only/);
  assert.ok(notes[0].startsWith(`${money(row.unmetCashFlow)} is not covered`));
});

test('working years do not claim a spending need, and long source lists are grouped',()=>{
  const working=plan.yearlyData.find(item=>item.phase==='accumulation');
  assert.match(answer(working).text,/still working/);
  const row={phase:'retired',spending:60,tax:0,ss:10,pension:10,fromCash:10,fromTaxable:10,from401k:10,fromIra:10};
  assert.match(answer(row).text,/\$20 from income and \$40 from your accounts/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {simulatePlan,DEFAULT_INPUTS,isShortfallYear} from '../src/finance/engine.js';
import {yearAnswer,yearFlow,roundingNote} from '../src/ui/yearAnswer.js';
import {accountLabel} from '../src/ui/accountPalette.js';
import {hasRetirementSpending} from '../src/ui/planStories.js';
import {buildOutlook} from '../src/ui/outlookModel.js';
import {forecastOutcome} from '../src/ui/forecasts.js';
import {zero,couple} from './fixtures.mjs';
import {fundingCases} from './funding-fixtures.mjs';

const money = value => '$'+Math.round(value).toLocaleString('en-US');
const total = items => items.reduce((sum,item)=>sum+item.amount,0);
const plan = simulatePlan(DEFAULT_INPUTS,{explainFunding:true});
const answer = (row,options={}) => yearAnswer(row,{money,closingMoney:money,...options});

test('money in plus any unpaid amount equals bills, taxes and deposits in every retirement year',()=>{
  for (const [name,input] of fundingCases) for (const row of simulatePlan(input,{explainFunding:true}).yearlyData) {
    if (row.phase === 'accumulation') continue;
    const {income,withdrawals,gap,out,saved,received,costs}=yearFlow(row,input.mode==='couple');
    assert.ok(!out.some(item=>item.key==='saved'));
    const kept=saved?.amount ?? 0;
    assert.ok(Math.abs(received+total(gap)-costs-kept)<=1,`${name} ${row.year}`);
    // Items under $1 are hidden, and engine fields are rounded separately.
    assert.ok(Math.abs(total([...income,...withdrawals,...gap])-total(out)-kept)<=12,`${name} ${row.year}`);
  }
});

test('a later medical bill does not turn a tax-only first year into a complete retirement budget',()=>{
  const inputs={...zero,currentAge:55,retirementAge:55,planThroughAge:90,balanceCash:350000,cashReturn:.04,healthcarePost65:1000};
  const result=simulatePlan(inputs,{explainFunding:true});
  const first=result.yearlyData[0];
  assert.equal(first.spending,0);
  assert.equal(first.stateTax,first.tax);
  assert.ok(result.yearlyData.some(r=>r.spending>0));
  const medical=result.yearlyData.find(r=>r.spending>0);
  assert.match(answer(medical,{missingBudget:true}).text,/before everyday retirement spending/);
  assert.match(answer(first).text,/\$234 for state income tax and no living expenses/);
  assert.doesNotMatch(answer(first).text,/You’d need/);
  assert.equal(hasRetirementSpending(inputs,result),false);
  assert.equal(forecastOutcome(inputs).missingBudget,true);
  const outlook=buildOutlook(result.yearlyData,{status:'ok'},true,true);
  assert.equal(outlook.tone,'caution');
  assert.equal(outlook.age,null);
  assert.match(outlook.headline,/Everyday retirement costs are missing/);
  assert.equal(buildOutlook(result.yearlyData,{status:'danger',firstShortfallYear:2026},true,true).age,55);
  const budgeted={...inputs,baseExpenses:30000};
  const updated=simulatePlan(budgeted);
  assert.equal(updated.yearlyData[0].spending,30000);
  assert.equal(hasRetirementSpending(budgeted,updated),true);
});

test('a household budget can start later, but categories outside the projection do not fund it',()=>{
  const inputs={mode:'couple',couple:couple({planThroughAge:65},{planThroughAge:65},{balanceCash:20000,
    baseExpenses:1200,lifestyleBudget:{enabled:true,simpleAnnual:0,level:'desired',phases:[],
      items:[{label:'Groceries',essential:100,desired:100,from:62}]}})};
  const result=simulatePlan(inputs);
  assert.equal(result.yearlyData[0].spending,0);
  assert.equal(result.yearlyData[2].spending,1200);
  assert.equal(hasRetirementSpending(inputs,result),true);
  inputs.couple.shared.lifestyleBudget.items[0].from=70;
  assert.equal(hasRetirementSpending(inputs,simulatePlan(inputs)),false);
});

test('a required withdrawal goes to taxes and a separate deposit, with precise totals before rounding',()=>{
  const row={phase:'medicare',age:66,spending:0,tax:1000.58,fromInherited:6000,surplusToCash:5000,
    fundingTrace:{accounts:[{key:'inherited',used:6000.14,required:6000.14}],income:[],surplus:4999.56}};
  const {flow,text}=answer(row);
  assert.equal(flow.received,6000.14);
  assert.equal(flow.costs,1000.58);
  assert.deepEqual(flow.out.map(i=>i.key),['tax']);
  assert.match(flow.withdrawals[0].label,/Required withdrawal/);
  assert.equal(flow.saved.amount,4999.56);
  assert.equal(flow.saved.destination,'cash');
  assert.match(text,/no living expenses/);
  assert.match(roundingNote(flow,1),/\$6,000\.14.*\$1,000\.58.*\$4,999\.56/);
  assert.equal(roundingNote(flow,2),null);
  assert.equal(roundingNote({...flow,received:5999.14},1),null);
  assert.equal(roundingNote({...flow,saved:null},1),null);
  assert.equal(yearFlow({...row,surplusToTaxable:5000,surplusToCash:0}).saved.destination,'your brokerage account');
});

test('a funded year names each source and amount',()=>{
  const row=plan.yearlyData.find(item=>item.phase!=='accumulation');
  const {text,notes}=answer(row);
  assert.equal(text,`You’re covered this year. You’d need ${money(row.spending+row.tax)}, and your plan uses ${money(row.fromCash)} from your cash and savings accounts and ${money(row.fromTaxable)} from selling investments in your brokerage account.`);
  assert.deepEqual(notes,[]);
});

test('brokerage sales, remaining investments and taxes are distinct amounts',()=>{
  const row={phase:'retired',spending:48000,tax:2000,fromCash:5000,fromTaxable:45000,realizedGain:7000,taxable:130000};
  const {flow,text}=answer(row,{couple:true});
  assert.match(text,/\$5,000 from your cash and savings accounts and \$45,000 from selling investments in your shared brokerage account/);
  assert.deepEqual(flow.withdrawals.map(item=>[item.label,item.amount]),[
    ['Cash and savings accounts',5000],['Brokerage account sales',45000],
  ]);
  assert.equal(flow.out.find(item=>item.key==='tax').amount,2000);
  assert.equal(accountLabel('taxable'),'Brokerage account');
  assert.equal(flow.received,50000);
  const noSales=answer({...row,fromTaxable:0,fromCash:50000});
  assert.doesNotMatch(noSales.text,/brokerage|selling/);
  assert.equal(noSales.flow.withdrawals.length,1);
});

test('a shortfall year states what can be paid and what is not covered',()=>{
  const row=plan.yearlyData.find(item=>isShortfallYear(item,plan.summary));
  const {text,notes}=answer(row,{short:true});
  assert.match(text,/can pay only/);
  assert.doesNotMatch(text,/covered/);
  assert.ok(notes[0].startsWith(`${money(row.unmetCashFlow)} is not covered`));
});

test('only a year with a budget and every bill paid is called covered',()=>{
  const row={phase:'retired',spending:54000,tax:6000,fromCash:60000};
  assert.equal(answer(row).text,'You’re covered this year. You’d need $60,000, and your plan uses $60,000 from your cash and savings accounts.');
  assert.equal(answer({...row,ss:20000,surplusToCash:20000}).text,
    'You’re covered this year. You’d need $60,000, and you’d receive $20,000 from Social Security and $60,000 from your cash and savings accounts.');
  // A gap too small to count as a shortfall still shows as unpaid in the bars.
  for (const [changes,options] of [[{fromCash:59988,unmetCashFlow:12}],[{},{missingBudget:true}],[{},{short:true}],[{fromCash:0}],[{spending:0,tax:0,fromCash:0}]])
    assert.doesNotMatch(answer({...row,...changes},options).text,/covered/);
});

test('working years do not claim a spending need, and long source lists are grouped',()=>{
  const working=plan.yearlyData.find(item=>item.phase==='accumulation');
  assert.match(answer(working).text,/still working/);
  const row={phase:'retired',spending:60,tax:0,ss:10,pension:10,fromCash:10,fromTaxable:10,from401k:10,fromIra:10};
  assert.match(answer(row).text,/\$20 from income and \$40 from your accounts/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {accountGroups,accountListError,accountShare,accountSum,applyAccountList,splitAccountList,typesFor} from '../src/finance/accountList.js';
import {DEFAULT_INPUTS,normalizeInputs,simulatePlan} from '../src/finance/engine.js';
import {chatProfile} from '../src/finance/chatFields.js';
import {inputError} from '../src/finance/inputValidation.js';
import {previewMode} from '../src/ui/householdSetup.js';
import {baselineChanges} from '../src/ui/baselineChanges.js';
import {newInheritance} from '../src/finance/inheritances.js';

const row = (name,amount,institution='Local bank') => ({name,institution,amount});
const single = normalizeInputs(DEFAULT_INPUTS);
const couple = normalizeInputs({...DEFAULT_INPUTS,mode:'couple'});

test('SR05 each account group is a share of every balance before credit card debt',()=>{
  // $150,000 of $600,000 is a quarter. Card debt never enters the total.
  assert.equal(accountShare(150000,600000),.25);
  assert.equal(accountShare(600000,600000),1);
  assert.equal(accountShare(500,1000000),.0005);
  assert.equal(accountShare(0,600000),0);
  assert.equal(accountShare(0,0),0);
});

test('Accounts includes held inheritances once and excludes future deposits for both household types',()=>{
  const account={...newInheritance('retirement'),birth:'1960-01-01',death:'2024-03-01',date:'2024-07-01',amount:200000,share:50};
  const stock={...newInheritance('stocks'),death:'2024-03-01',date:'2024-07-01',amount:50000,sale:'2035-05-01'};
  const inheritances=[account,stock,{...account,date:'2030-06-01'},{...account,included:false}];
  const individual={...single,projectionStartYear:2026,balanceInherited:360000,inheritances};
  const two={...couple,couple:{...couple.couple,shared:{...couple.couple.shared,projectionStartYear:2026,inheritances}}};
  for (const plan of [individual,two]) {
    const groups=accountGroups(plan).flatMap(s=>s.groups);
    const retirement=groups.filter(g=>g.series==='inherited');
    assert.equal(retirement.length,1);
    assert.equal(retirement[0].amount,plan===individual?460000:100000);
    assert.equal(groups.find(g=>g.field==='held-stocks').amount,50000);
    assert.equal(groups.reduce((s,g)=>s+g.amount,0)-(plan===individual?plan:plan.couple.shared).creditCardDebt,simulatePlan(plan).summary.currentTotal);
  }
});

test('organizing a balance preserves the entire projection and leaves the source untouched',()=>{
  const source = structuredClone(single);
  const next = applyAccountList(source,'individual','balanceCash',[row('Checking',10000.01),row('Money market',39999.99)]);
  assert.deepEqual(source,single);
  assert.equal(next.balanceCash,source.balanceCash);
  assert.equal(inputError(next),null);
  const result = simulatePlan(next);
  assert.deepEqual(result,simulatePlan(single));
  assert.deepEqual(baselineChanges(single,next),[]);
  assert.equal(JSON.stringify(chatProfile(next,result)).includes('Local bank'),false);
  const restored = normalizeInputs(JSON.parse(JSON.stringify(next)));
  assert.deepEqual(restored.accountList,next.accountList);
  assert.equal(accountSum([row('A',.1),row('B',.2)]),.3);
});

test('a split changes precisely one total and does not reset tax and contribution fields',()=>{
  const plan = applyAccountList(single,'individual','balance401k',[row('Plan A',200000),row('Plan B',320000)]);
  const {accountList,balance401k,...other} = plan;
  assert.deepEqual({...other,balance401k:single.balance401k},single);
  assert.equal(accountList.balance401k.length,2);
  assert.equal(balance401k,520000);
  assert.equal(simulatePlan(plan).summary.currentTotal,simulatePlan(single).summary.currentTotal+20000);
  const reduced = applyAccountList(plan,'individual','balance401k',[row('B',320000)]);
  assert.equal(reduced.balance401k,320000);
  const emptied = applyAccountList(reduced,'individual','balance401k',[]);
  assert.equal(emptied.balance401k,0);
  assert.equal(emptied.accountList,undefined);
});

test('a mismatched stored balance blocks projections until the user chooses one source',()=>{
  const initial = applyAccountList(single,'individual','balanceTaxable',[row('Taxable',600)]);
  const edited = {...initial,balanceTaxable:750};
  const group = accountGroups(edited)[0].groups.find(g=>g.field==='balanceTaxable');
  assert.equal(group.stale,true);
  assert.equal(group.amount,750);
  assert.match(inputError(edited),/differs from the listed accounts/);
  assert.equal(simulatePlan(edited).summary.calculationValid,false);
  assert.equal(applyAccountList(edited,'individual',group.field,group.rows).balanceTaxable,600);
  const cleared = applyAccountList(edited,'individual',group.field,null);
  assert.equal(cleared.balanceTaxable,750);
  assert.equal(simulatePlan(cleared).summary.currentTotal,simulatePlan(initial).summary.currentTotal+150);
  assert.equal(cleared.accountList,undefined);
});

test('owners cannot pool retirement balances or duplicate the shared brokerage',()=>{
  const plan = applyAccountList(couple,'spouse','balanceRoth401k',[row('Employer Roth',500)]);
  const updated = applyAccountList(plan,'shared','balanceTaxable',[row('Joint',900)]);
  assert.deepEqual(updated.couple.primary,couple.couple.primary);
  assert.equal(updated.couple.spouse.balanceRoth,0);
  assert.equal(updated.couple.spouse.balanceRoth401k,500);
  assert.equal(updated.couple.shared.balanceTaxable,900);
  assert.equal(accountGroups(updated).reduce((sum,s)=>sum+s.total,0),simulatePlan(updated).summary.currentTotal);
  for (const [owner,field] of [['primary','balanceCash'],['spouse','balanceInherited'],['shared','balance401k'],['individual','balanceHsa']]) {
    assert.throws(()=>applyAccountList(couple,owner,field,[row('Invalid',100)]));
  }
  assert.throws(()=>applyAccountList(single,'individual','balanceInherited',[row('First',10),row('Other',30)]));
  assert.equal(typesFor('individual').length,8);
});

test('single to couple transfer keeps the correct breakdowns without linking references',()=>{
  let plan = applyAccountList(single,'individual','balanceHsa',[row('HSA',2000)]);
  plan = applyAccountList(plan,'individual','balanceCash',[row('Checking',43000)]);
  plan = applyAccountList(plan,'individual','balanceInherited',[row('Inherited',500)]);
  const primary = splitAccountList(plan,'primary');
  const shared = splitAccountList(plan,'shared');
  assert.deepEqual(Object.keys(primary.accountList),['balanceHsa']);
  assert.deepEqual(Object.keys(shared.accountList),['balanceCash']);
  assert.notEqual(primary.accountList.balanceHsa,plan.accountList.balanceHsa);
  assert.deepEqual(splitAccountList(single,'primary'),{});
  const switched = previewMode(plan,'couple').next;
  assert.deepEqual(switched.couple.primary.accountList,primary.accountList);
  assert.deepEqual(switched.couple.shared.accountList,shared.accountList);
  assert.equal(switched.couple.spouse.accountList,undefined);
  assert.equal(inputError(switched),null);
});

test('import validation rejects malformed lists and preserves cents',()=>{
  for (const broken of [null,[],{madeUp:[row('Unknown',0)]},{balanceCash:[]},
    ...[null,row('',0),row('Bad',-.25),row('Bad',.001),row('Bad',Infinity),row('Bad','100'),row('A',0,[])]
      .map(item=>({balanceCash:[item]})),
    {balanceCash:[row('Checking',100),row(' checking ',200)]}]) {
    assert.ok(accountListError({accountList:broken}));
    assert.ok(inputError({...single,accountList:broken}));
  }
  assert.equal(accountListError({accountList:{balanceCash:[row('Checking',10.25),row('Checking',10.25,'Other')]}}),null);
  assert.ok(accountListError({accountList:{balance401k:[row('Plan',300)]}},'shared'));
  const malformed = structuredClone(couple);
  malformed.couple.shared.accountList={balance401k:[row('Wrong owner',10)]};
  assert.ok(inputError(malformed));
});

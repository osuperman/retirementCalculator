import test from 'node:test';
import assert from 'node:assert/strict';
import {zero,couple} from './fixtures.mjs';
import {normalizeInputs} from '../src/finance/engine.js';
import {newInheritance} from '../src/finance/inheritances.js';
import {balanceRows,hasSeparateCards,reviewBalances,previewBalances} from '../src/ui/balanceReview.js';
import {saveBalance} from '../src/ui/trackingModel.js';
import {readTracking,writeTracking} from '../src/ui/trackingStore.js';

const named=(name,amount)=>({name,institution:'',amount});
const example={...zero,baseExpenses:12000,balance401k:625000,balanceRoth:170000,balanceTaxable:230000,balanceCash:50000,
  accountList:{balance401k:[named('Fidelity',625000)],balanceRoth:[named('Vanguard',170000)]}};
const values=(rows,changes={})=>rows.map(row=>String(changes[row.field] ?? row.opening));

test('BR01 Statement example, opening projection and unchanged projection',()=>{
  const rows=balanceRows(example);
  assert.equal(rows.length,4);
  const review=reviewBalances(rows,values(rows,{balance401k:650000,balanceRoth:175000,balanceTaxable:225000}));
  assert.deepEqual([review.previous,review.amount,review.change],[1075000,1100000,25000]);
  assert.deepEqual(review.rows.map(row=>row.change),[0,-5000,25000,5000]);
  const preview=previewBalances(example,review);
  assert.equal(preview.inputs.accountList.balance401k[0].amount,650000);
  assert.equal(preview.results.summary.currentTotal,1100000);
  assert.equal(preview.results.yearlyData[0].total,1088000);
  assert.equal(example.accountList.balance401k[0].amount,625000);
  const same=reviewBalances(rows,values(rows));
  assert.equal(same.change,0);
  assert.deepEqual(previewBalances(example,same).inputs,example);
});

test('BR02 Shared accounts once, each spouse separately, cents and debt',()=>{
  const plan=normalizeInputs({mode:'couple',couple:couple(
    {name:'Jules',balanceHsa:10,accountList:{balanceHsa:[named('My HSA',10)]}},
    {name:'Sam',balanceHsa:20,accountList:{balanceHsa:[named('My HSA',20)]}},
    {balanceCash:30,baseExpenses:1000,creditCardDebt:15,accountList:{balanceCash:[named('Wallet',30),named('Vault',0)]}}
  )});
  const rows=balanceRows(plan);
  assert.deepEqual(rows.map(r=>r.opening),[30,0,10,20,15]);
  const review=reviewBalances(rows,['1.01','2.02','0','20.05','25']);
  assert.deepEqual([review.previous,review.amount,review.change],[45,-1.92,-46.92]);
  assert.equal(review.rows.at(-1).change,10);
  const {inputs}=previewBalances(plan,review);
  assert.equal(inputs.couple.shared.balanceCash,3.03);
  assert.equal(inputs.couple.primary.accountList.balanceHsa[0].amount,0);
  assert.equal(inputs.couple.spouse.balanceHsa,20.05);
  assert.equal(inputs.couple.shared.creditCardDebt,25);
  assert.equal(plan.couple.shared.creditCardDebt,15);
});

test('BR03 Blank is missing, zero is valid, conflicting lists cannot be reviewed',()=>{
  const rows=balanceRows({...zero,balanceCash:1});
  for(const invalid of ['','  ','-1','0.001','1e6','NaN','1,2','9999999999999999']){
    const review=reviewBalances(rows,[invalid]);
    assert.equal(review.amount,null);
    assert.ok(review.rows[0].error);
    assert.throws(()=>previewBalances(zero,review));
  }
  assert.equal(reviewBalances(rows,['0']).amount,0);
  assert.equal(reviewBalances(rows,['$1,234.50']).amount,1234.5);
  assert.deepEqual(balanceRows(zero),[]);
  assert.throws(()=>balanceRows({...example,balance401k:55}),/differs/);
  assert.throws(()=>balanceRows({...example,accountList:{balanceCash:[named('A',1),named('A',1)]}}),/distinct/);
  const one={...named('Checking',25000),institution:'Fictional Bank'};
  const two={...one,name:'Checking ',institution:'fictional bank'};
  assert.throws(()=>balanceRows({...example,accountList:{balanceCash:[one,two]}}),/distinct/);
  const separate=balanceRows({...example,accountList:{balanceCash:[one,{...two,institution:'Second Bank'}]}});
  assert.equal(separate.filter(row=>row.field==='balanceCash').length,2);
  assert.equal(reviewBalances(separate,values(separate)).amount,1075000);
});

test('BR02 Separately listed credit cards stay in the debt schedule and outside both balance entry methods',()=>{
  const card={kind:'Credit card',name:'Everyday',startYear:null,balance:1200,apr:0,months:12};
  const inputs={...zero,balanceCash:10000,baseExpenses:1000,propertyDebt:{properties:[],debts:[card]}};
  assert.equal(hasSeparateCards(inputs),true);
  assert.equal(hasSeparateCards({...zero,creditCardDebt:1200}),false);
  assert.equal(hasSeparateCards({mode:'couple',couple:couple({},{},inputs)}),true);
  const review=reviewBalances(balanceRows(inputs),['10000']);
  assert.equal(review.amount,10000);
  assert.equal(review.accounts.length,1);
  const {results}=previewBalances(inputs,review);
  assert.equal(results.summary.currentTotal,10000);
  assert.equal(results.yearlyData[0].total,7800);
  for(const accounts of [undefined,review.accounts]) {
    const date='2025-12-31';
    const rows=saveBalance([],{date,accounts,separateCards:true,amount:10000,note:''});
    const [saved]=saveBalance(rows,{date,amount:10000,note:'Review'},date);
    assert.equal(saved.separateCards,true);
    assert.equal(saved.amount,10000);
  }
});

test('BR04 Record itemized entries, retain older totals, refuse duplicate dates and inconsistent totals',()=>{
  const rows=balanceRows(example);
  const {amount,accounts}=reviewBalances(rows,values(rows,{balanceCash:40000}));
  const older={date:'2024-01-10',amount:1234,note:'Earlier'};
  const entry={date:'2025-01-09',amount,accounts,note:''};
  const balances=saveBalance([older],entry);
  assert.deepEqual(balances,[entry,older]);
  assert.throws(()=>saveBalance(balances,entry),/already/);
  assert.throws(()=>saveBalance([], {...entry,amount:1}));
  assert.throws(()=>saveBalance([], {...entry,accounts:[...accounts,accounts[0]]}));
  const updated=saveBalance(balances,{date:entry.date,note:'Edited',amount},entry.date);
  assert.deepEqual(updated[0].accounts,accounts);
  const scope={scenarioId:'review',mode:'single'};
  const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  const current=readTracking(scope,storage);
  writeTracking(scope,current,{...current.group,balances},storage);
  assert.deepEqual(readTracking(scope,storage).group.balances,balances);
  assert.equal(reviewBalances(rows,values(rows),balances[0]).change,10000);
});

test('BR05 Include opening shares once, preserve future events and exclude property',()=>{
  const holding={...newInheritance('stocks'),date:'2025-10-01',death:'2025-09-01',sale:'2027-01-01',amount:8000,share:25};
  const plan={...zero,balanceCash:10000,baseExpenses:1000,inheritances:[holding,
    {...holding,date:'2026-01-01'},{...holding,kind:'property'}]};
  const rows=balanceRows(plan);
  assert.deepEqual(rows.map(r=>r.opening),[10000,2000]);
  const review=reviewBalances(rows,['9800','2250']);
  assert.equal(review.amount,12050);
  const {inputs,results}=previewBalances(plan,review);
  assert.equal(inputs.inheritances[0].amount,9000);
  assert.equal(inputs.inheritances[0].share,25);
  assert.equal(results.summary.currentTotal,12050);
  assert.deepEqual(inputs.inheritances.slice(1),plan.inheritances.slice(1));
  assert.equal(holding.amount,8000);
  const closed=previewBalances(plan,reviewBalances(rows,['10000','0']));
  assert.equal(closed.inputs.inheritances[0].included,false);
  assert.equal(closed.results.summary.currentTotal,10000);
  assert.equal(holding.included,true);
});

test('BR05 Warn when inherited stock basis follows the changed balance and preserve explicit basis',()=>{
  const stock={...newInheritance('stocks'),name:'Family shares',date:'2025-10-01',death:'2025-09-01',
    sale:'2027-01-01',amount:400000,share:25};
  const review=(basis,value)=>{
    const plan={...zero,planThroughAge:61,baseExpenses:1000,inheritances:[{...stock,basis}]};
    return previewBalances(plan,reviewBalances(balanceRows(plan),[value]));
  };
  const implicit=review(null,150000);
  assert.equal(implicit.inputs.inheritances[0].amount,600000);
  assert.equal(implicit.inputs.inheritances[0].basis,null);
  assert.equal(implicit.results.yearlyData[0].schedule.bequests.stockBasis,150000);
  assert.equal(implicit.results.yearlyData[1].schedule.bequests.gain,0);
  assert.match(implicit.basisWarning,/Family shares/);
  assert.match(implicit.basisWarning,/tax basis.*new balance.*tax/i);
  const explicit=review(400000,150000);
  assert.equal(explicit.inputs.inheritances[0].basis,400000);
  assert.equal(explicit.results.yearlyData[0].schedule.bequests.stockBasis,100000);
  assert.equal(explicit.results.yearlyData[1].schedule.bequests.gain,50000);
  assert.equal(explicit.basisWarning,'');
  assert.equal(review(0,150000).basisWarning,'');
  assert.equal(review(null,100000).basisWarning,'');
  assert.equal(review(null,0).basisWarning,'');
});

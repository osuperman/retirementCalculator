import test from 'node:test';
import assert from 'node:assert/strict';
import { simulatePlan } from '../src/finance/engine.js';
import { newInheritance } from '../src/finance/inheritances.js';
import { fundingAccountLabel } from '../src/ui/rothFundingLabels.js';
import { couple, zero } from './fixtures.mjs';

const opening = {...zero, balanceInherited:120000, inheritedDeathYear:2025,
  inheritedDeceasedBirthYear:1965, inheritedPlanType:'403bTsa', baseExpenses:20000};
const label = plan => fundingAccountLabel(plan,'inherited','Inherited account');
const payments = ['River IRA','Hill IRA'].map(name => ({...newInheritance('retirement'),
  name,amount:80000,annual:3000,birth:'1965-01-01',death:'2025-01-01',date:'2025-02-01'}));

test('the withdrawal trace uses the named opening contract even with other retirement inheritances',()=>{
  const plan = {...opening, inheritedContractLabel:'School plan', inheritances:payments};
  const [row] = simulatePlan(plan,{explainFunding:true}).yearlyData;
  assert.equal(row.inheritanceReceived,6000);
  const account = row.fundingTrace.accounts.find(a=>a.key==='inherited');
  assert.ok(account.used>0);
  assert.equal(Math.round(account.used),row.fromInherited);
  assert.equal(fundingAccountLabel(plan,account.key,account.label),'Inherited 403(b) · School plan');
  assert.equal(fundingAccountLabel(plan,'cash','Cash and savings accounts'),'Cash and savings accounts');
});

test('older account names require one matching opening balance and never override the contract name',()=>{
  const row = {name:'Family account',institution:'Example Bank',amount:opening.balanceInherited};
  const plan = {...opening,inheritedPlanType:'ira',accountList:{balanceInherited:[row]}};
  assert.equal(label(plan),'Inherited IRA · Family account · Example Bank');
  assert.equal(label({...plan,inheritedContractLabel:'  Aunt’s inherited IRA '}),'Aunt’s inherited IRA');
  assert.equal(label({...plan,balanceInherited:1}),'Inherited IRA');
  assert.equal(label({...plan,accountList:{balanceInherited:[row,row]}}),'Inherited IRA');
});

test('unnamed accounts use the supported type and never assume a qualified plan is an IRA',()=>{
  assert.equal(label({...opening,inheritedPlanType:'qualifiedOther'}),'Inherited retirement plan');
  assert.equal(label({...opening,inheritedPlanType:'nonqualifiedAnnuity'}),'Inherited annuity');
  assert.equal(label({...opening,inheritedPlanType:'',inheritedTaxType:'nonqualified'}),'Inherited annuity');
  assert.equal(label({...zero,inheritances:payments}),'Inherited account');
});

test('couples receive scheduled payments without an inherited withdrawal account',()=>{
  const plan = {...opening,mode:'couple',inheritedContractLabel:'Unused individual account',
    couple:couple({name:'Sam'},{name:'Lee'},{baseExpenses:2000,inheritances:payments})};
  const [row] = simulatePlan(plan,{explainFunding:true}).yearlyData;
  assert.equal(row.inheritanceReceived,6000);
  assert.ok(!row.fundingTrace.accounts.some(a=>a.key==='inherited'));
  assert.equal(label(plan),'Inherited account');
  for (const account of row.fundingTrace.accounts)
    assert.equal(fundingAccountLabel(plan,account.key,account.label),account.label);
});

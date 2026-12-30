import test from 'node:test';
import assert from 'node:assert/strict';
import { budgetEntryAmount, budgetEquivalent } from '../src/ui/budgetEntry.js';

test('BS06 category fields round half cents consistently and retain correctable entries',()=>{
  assert.equal(budgetEntryAmount(.41/12,1),.03);
  assert.equal(budgetEntryAmount(.42/12,1),.04);
  assert.equal(budgetEntryAmount(.43/12,1),.04);
  assert.equal(budgetEntryAmount(.42/12,12),.42);
  assert.equal(budgetEntryAmount(1000/12,1),83.33);
  assert.equal(budgetEntryAmount(1000/12,12),1000);
  assert.equal(budgetEntryAmount(0,1),0);
  assert.equal(budgetEntryAmount(-1.25,12),-15);
  assert.equal(budgetEntryAmount(-1.25,1),-1.25);
  for(const value of ['',null,undefined,'45',NaN,Infinity]) assert.equal(budgetEntryAmount(value,1),'');
  assert.equal(budgetEntryAmount(12,0),'');
});

test('BS06 switching units always uses the unrounded monthly draft amount',()=>{
  const groceries=1000/12;
  assert.equal(budgetEquivalent(groceries,12),'$83.33 a month');
  assert.equal(budgetEquivalent(groceries,1),'$1,000 a year');
  assert.equal(budgetEquivalent(83.33,1),'$999.96 a year');
  assert.equal(budgetEquivalent(1000,1),'$12,000 a year');
  assert.equal(budgetEquivalent(1000.01/12,1),'$1,000.01 a year');
});

test('BS06 zero extras stay zero and positive fractions of a cent stay distinct',()=>{
  assert.equal(budgetEquivalent(0,12),'$0 a month');
  assert.equal(budgetEquivalent(0,1),'$0 a year');
  assert.equal(budgetEquivalent(-0,1),'$0 a year');
  assert.equal(budgetEquivalent(.05/12,12),'<$0.01 a month');
  assert.equal(budgetEquivalent(.06/12,12),'$0.01 a month');
  assert.equal(budgetEquivalent(.07/12,12),'$0.01 a month');
  assert.equal(budgetEquivalent(.42/12,12),'$0.04 a month');
});

test('BS06 an unfinished or invalid entry has no equivalent',()=>{
  for(const input of ['',null,undefined,'45',NaN,Infinity,-.01,10000000000.01]) {
    assert.equal(budgetEquivalent(input,12),null);
    assert.equal(budgetEquivalent(input,1),null);
  }
  assert.equal(budgetEquivalent(10000000000,1),'$120,000,000,000 a year');
  for(const unit of [0,2,'12',null,undefined]) assert.equal(budgetEquivalent(100,unit),null);
});

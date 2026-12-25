import test from 'node:test';
import assert from 'node:assert/strict';
import {couple,zero} from './fixtures.mjs';
import {normalizeInputs,parseSettingsText,simulatePlan} from '../src/finance/engine.js';
import {inputError} from '../src/finance/inputValidation.js';
import {budgetError,setBudget} from '../src/finance/lifestyle.js';
import {annualCategories,everydayCategories,withAnnualCosts,workingHealth} from '../src/finance/spendingCategories.js';
import {newInheritance} from '../src/finance/inheritances.js';
import {scaledBudget} from '../src/finance/fundingStatus.js';
import {readStore} from '../src/ui/scenarioStore.js';
import {previewMode} from '../src/ui/householdSetup.js';

const item=(label,from=null,to=null)=>({label,essential:400,desired:500,from,to});
const details=(...items)=>({enabled:true,level:'desired',simpleAnnual:63493,items,phases:[]});
const both=shared=>[{...zero,...shared},{mode:'couple',couple:couple({},{},shared)}];
const blocked=plan=>{
  assert.ok(inputError(plan));
  assert.equal(simulatePlan(plan).yearlyData.length,0);
  assert.equal(parseSettingsText(JSON.stringify(plan)).applied.length,0);
};

test('Only everyday costs are choices. Dedicated costs cannot be smuggled in by importing a category',()=>{
  assert.equal(budgetError(details(...everydayCategories.map(name=>item(name)))),null);
  for(const label of ['Healthcare','Health insurance','Medicare','Mortgage','Debt','Rent','HOA','Property taxes',
    'Nursing home','Long-term care','Income tax','Car loan','One-time expenses','Other','Everyday spending','Home','Housing and food','Living']) {
    assert.ok(!everydayCategories.includes(label));
    for (const source of both({})) blocked(setBudget(source,details(item(label))));
  }
  assert.ok(annualCategories('workingExpenses').includes(workingHealth));
  assert.ok(!annualCategories('survivorBaseExpenses').includes(workingHealth));
});

test('A budget replaces the full annual estimate. Each medical, housing and scheduled cost is added once',()=>{
  const plan={...zero,baseExpenses:63493,healthcarePre65:1200,monthlyRent:1200,careYear:2026,careYears:1,careCost:1200,
    expenseYear:2026,expenseAmount:1200,balanceCash:100000};
  for (const source of [plan,{mode:'couple',couple:couple({healthcarePre65:600},{healthcarePre65:600},plan)}]) {
    const next=setBudget(source,details(item('Groceries')));
    const row=simulatePlan(next).yearlyData[0];
    assert.equal(row.spending,6000+1200+14400+1200+1200);
    assert.equal(row.total,100000-row.spending);
    assert.equal(simulatePlan(normalizeInputs(JSON.parse(JSON.stringify(next)))).yearlyData[0].spending,row.spending);
    assert.deepEqual(simulatePlan(setBudget(source,{...details(item('Groceries')),enabled:false})),simulatePlan(source));
  }
});

test('Duplicates, aliases and touching age ranges are blocked, independent periods stay distinct',()=>{
  for (const items of [[item('Travel'),item(' TRAVEL ')],[item('Travel',null,65),item('Trips',65)],
    [item('Everyday spending'),item('Dining out')],[item('Groceries'),item('GRO.CERIES')]]) {
    assert.ok(budgetError(details(...items)));
    for(const plan of both({})) blocked(setBudget(plan,details(...items)));
  }
  const plan=setBudget({...zero,planThroughAge:62},details(item('Travel',null,60),item('Travel',61)));
  assert.equal(plan.baseExpenses,6000);
  assert.deepEqual(simulatePlan(plan).yearlyData.map(r=>r.spending),[6000,6000,6000]);
});

test('Working, retirement and survivor amounts replace each other. Annual rows and totals must agree',()=>{
  const plan=withAnnualCosts(setBudget({...zero,retirementMonth:7,salaryConfirmed:true,healthcarePre65:1200},
    details(item('Groceries'))),'workingExpenses',{Groceries:3000,[workingHealth]:600});
  assert.equal(simulatePlan(plan).yearlyData[0].spending,3600/2+6000/2+1200/2);
  blocked({...plan,workingExpenses:7200});
  blocked({...plan,workingExpensesItems:{Rent:3600}});
  assert.equal(withAnnualCosts(plan,'workingExpenses',{}).workingExpenses,0);
  assert.equal(withAnnualCosts(plan,'workingExpenses',null).workingExpenses,null);
  const joint=withAnnualCosts(previewMode(normalizeInputs(plan),'couple').next,'survivorBaseExpenses',{Groceries:2400});
  assert.deepEqual(joint.couple.shared.workingExpensesItems,plan.workingExpensesItems);
  const shared=joint.couple.shared;
  assert.equal(inputError(joint),null);
  const scaled={...shared,...scaledBudget(shared,3000)};
  assert.equal(scaled.survivorBaseExpensesItems.Groceries,1200);
  assert.equal(inputError(scaled),null);
});

test('One card method per household and one mortgage per property, with distinct loans still allowed',()=>{
  const loan={kind:'Credit card',name:'Bank',balance:1200,apr:.04,months:12,startYear:null};
  const propertyDebt={debts:[loan],properties:[]};
  for (const source of both({propertyDebt,creditCardDebt:500})) blocked(source);
  assert.equal(inputError({...zero,propertyDebt}),null);
  for(const source of both({mortgageBalance:1200,mortgageApr:.04,mortgageMonths:12,
    propertyDebt:{...propertyDebt,debts:[{...loan,kind:'Adjustable-rate mortgage'}]}})) blocked(source);
  for (const name of ['Groceries','Rent','Healthcare','Home insurance','Mortgage','Property taxes']) {
    blocked({...zero,propertyDebt:{...propertyDebt,debts:[{...loan,kind:'Other',name}]}});
  }
  const house={...loan,name:'Cabin',kind:undefined,value:3000,annualCosts:0,annualRent:0,growth:0,saleCostRate:0,saleYear:null};
  blocked({...zero,propertyDebt:{properties:[house],debts:[{...loan,kind:'Other',name:'Cabin mortgage'}]}});
  assert.equal(inputError({...zero,propertyDebt:{properties:[house],debts:[{...loan,kind:'Car loan'}]}}),null);
});

test('The same inheritance, opening holding or conversion history cannot be counted twice',()=>{
  const cash={...newInheritance('cash'),amount:2000,date:'2026-01-01'};
  for(const source of both({inheritances:[cash,{...cash}]})) blocked(source);
  const stock={...newInheritance('stocks'),name:'Family stock',amount:5000,date:'2025-01-01',death:'2024-10-01',sale:'2026-01-01'};
  blocked({...zero,inheritances:[stock],accountList:{balanceTaxable:[{name:'Family Stock',amount:5000,institution:''}]}});
  assert.equal(inputError({...zero,inheritances:[cash,{...cash,included:false}]}),null);
  const move={year:2025,amount:2000};
  blocked({...zero,rothConversions:[move,move]});
  assert.equal(inputError({mode:'couple',couple:couple({rothConversions:[move]},{rothConversions:[move]})}),null);
});

test('A saved conflict remains available for repair, and never invalidates another household',()=>{
  const inputs=setBudget(zero,details(item('Travel'),item('Travel')));
  const store={version:1,scenarios:[{id:'fix',name:'Fix',inputs},{id:'ok',name:'Valid',inputs:zero}]};
  assert.deepEqual(readStore(JSON.stringify(store)),JSON.parse(JSON.stringify(store)));
  blocked(inputs);
  assert.equal(inputError({...inputs,mode:'couple',couple:couple()}),null);
});

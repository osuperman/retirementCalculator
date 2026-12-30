import test from 'node:test';
import assert from 'node:assert/strict';
import { startPlan } from '../src/ui/startPlan.js';
import { applyForecast } from '../src/ui/forecasts.js';
import { searchIndex, predict } from '../src/ui/predictiveSearch.js';
import { baselineChanges } from '../src/ui/baselineChanges.js';
import { changeGroups, testSetting } from '../src/ui/changeEffects.js';
import { simulatePlan } from '../src/finance/engine.js';
import { setBudget } from '../src/finance/lifestyle.js';
import { fieldLabel } from '../src/finance/fieldLabels.js';

const ages={currentAge:45,retirementAge:60,planThroughAge:95};
const groceries={label:'Groceries',essential:850,desired:850,from:60,to:null};
const budget={enabled:true,simpleAnnual:0,entryUnit:1,level:'desired',items:[groceries],phases:[]};
for (const household of ['individual','couple']) {
  const joint=household==='couple';
  const fresh=()=>startPlan(ages,joint ? {...ages,currentAge:43} : null);
  const shared=plan=>joint ? plan.couple.shared : plan;
  test(household+' rate searches compare a named forecast with the working plan and reset in Expected',()=>{
    const plan=fresh();
    Object.assign(shared(plan),{inflation:.03,cashReturn:.02,ssCola:null,healthInflation:null});
    const original=structuredClone(plan);
    const active=applyForecast(plan,'custom',{custom:{inflation:.038,cashReturn:.042,ssCola:.019,healthInflation:.063}});
    const keys=['inflation','cashReturn','ssCola','healthInflation','retirementAge'];
    const labels=new Map([['Rates',keys.map(key=>({key,label:fieldLabel(key),page:'basics',
      owner:joint && key==='retirementAge' ? 'primary' : undefined}))]]);
    const index=searchIndex([],labels,active,{plan,name:'Custom'});
    const best=predict(index,'inflation').results[0];
    assert.equal(best.key,'inflation');
    assert.equal(best.value,'3.8%');
    assert.deepEqual(best.preview,{name:'Custom',current:'3%'});
    for (const [key,preview,current] of [['cashReturn','4.2%','2%'],['ssCola','1.9%','Follows inflation'],
      ['healthInflation','6.3%','Follows inflation']]) {
      const {item}=index.find(({item})=>item.key===key);
      assert.equal(item.value,preview);
      assert.deepEqual(item.preview,{name:'Custom',current});
    }
    assert.equal(index.find(({item})=>item.key==='retirementAge').item.preview,undefined);
    const expected=predict(searchIndex([],labels,plan),'inflation').results[0];
    assert.equal(expected.value,'3%');
    assert.equal(expected.preview,undefined);
    assert.deepEqual(plan,original);
  });

  test(household+' grocery entry is one change and undo keeps an unrelated balance edit',()=>{
    const original=fresh();
    const added=setBudget(original,structuredClone(budget));
    const changes=baselineChanges(original,added);
    assert.equal(changes.length,1);
    assert.equal(changes[0].before,'Not entered');
    assert.equal(changes[0].after,'Groceries · $850 a month from age 60 · $10,200 a year');
    assert.doesNotMatch(changes[0].label,/items|lifestyle|entry unit|enabled/i);
    const edited=structuredClone(added);
    shared(edited).balanceCash=125000;
    const snapshot=structuredClone(edited);
    const groups=changeGroups(baselineChanges(original,edited));
    assert.equal(groups.length,2);
    const selected=groups.find(group=>group.fields.includes('lifestyleBudget'));
    const result=testSetting({inputs:original,results:simulatePlan(original)},edited,selected);
    assert.equal(result.issue,undefined);
    const expected=structuredClone(original);
    shared(expected).balanceCash=125000;
    assert.deepEqual(result.undo,expected);
    assert.deepEqual(edited,snapshot);
    assert.deepEqual(baselineChanges(added,original).map(change=>change.before),[changes[0].after]);
  });
}

test('budget changes reflect age ranges, phases, spending levels and scaling, ignoring display preferences',()=>{
  const plan=startPlan(ages);
  const original=setBudget(plan,budget);
  const adjusted={...original,baseExpenses:5100};
  assert.match(baselineChanges(original,adjusted)[0].after,/\$425 a month from age 60 · \$5,100 a year/);
  const same=setBudget(plan,{...budget,entryUnit:12,simpleAnnual:8500,items:[{...groceries,to:undefined}]});
  assert.deepEqual(baselineChanges(original,same),[]);
  const edited=setBudget(plan,{...budget,level:'essential',
    items:[{...groceries,to:84,desired:900}],phases:[{label:'Later years',age:80,percent:85}]});
  const changes=baselineChanges(original,edited);
  assert.equal(changes.length,1);
  assert.match(changes[0].after,/through age 84.*\$900 with extras.*Later years · 85% from age 80.*Essentials only/);
  assert.deepEqual(baselineChanges({optional:null},{}),[]);
});

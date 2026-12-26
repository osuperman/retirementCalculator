import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_INPUTS } from '../src/finance/engine.js';
import { searchCatalog } from '../src/ui/searchCatalog.js';
import { questionCatalog } from '../src/ui/retirementQuestions.js';
import { predict, searchIndex, groupResults } from '../src/ui/predictiveSearch.js';

function fixture(couple=false) {
  const a={...DEFAULT_INPUTS,currentAge:60,ssIncome:21600,ssAge:67,projectionStartYear:2027,name:'Jo'};
  const b={...a,currentAge:59,ssAge:69,name:'Robin'};
  const inputs=couple?{mode:'couple',couple:{primary:a,spouse:b,shared:a}}:a;
  const labels=new Map();
  for(const owner of couple?['primary','spouse']:['individual']) {
    const title=couple?inputs.couple[owner].name+': income':'Income';
    const fields=[
      ['ssYear','Year you start Social Security'],['ssAge','Age you start Social Security'],
      ['ssIncome','Yearly Social Security at full retirement age'],['pensionStartAge','Age your pension starts'],
      ['pensionIncome','Pension per year'],['salaryIncome','Yearly salary before tax'],
    ];
    labels.set(title,fields.map(([key,label])=>({owner,page:'income',label,key})));
    labels.set(couple?inputs.couple[owner].name+': ages':'Your ages',[
      {page:'basics',owner,key:'retirementAge',label:'Age you retire'},
    ]);
    labels.set((couple?(owner==='primary'?'Primary: ':'Spouse: '):'')+'Tax and account details',[
      {page:'taxes',owner,key:'medicareStartYear',label:'Year you join Medicare'},
      {page:'taxes',owner,key:'ssClaimMonth',label:'Month your Social Security starts'},
    ]);
  }
  labels.set('Your home',[{page:'spending',key:'mortgageBalance',label:'What you still owe'}]);
  const catalog=[...searchCatalog({couple,inputs}),...questionCatalog(couple)];
  const index=searchIndex(catalog,labels,inputs);
  return query=>predict(index,query);
}

test('predict common edits from partial words, everyday wording and dates',()=>{
  const find=fixture();
  for (const [query,key] of [
    ['soc','ssYear'],['social sec','ssYear'],['Social Security','ssYear'],['SSA','ssYear'],
    ['SS start year','ssYear'],['where do I set the year I want to start Social Security?','ssYear'],
    ['when do I start collecting social security','ssYear'],['SS age','ssAge'],
    ['start SS at 65','ssAge'],['social security age 65','ssAge'],
    ['Social Security amount','ssIncome'],['SS start month','ssClaimMonth'],
    ['set my pension date','pensionStartAge'],['Medicare','medicareStartYear'],
    ['edit my mortgage balance','mortgageBalance'],['my paycheck','salaryIncome'],
  ]) assert.equal(find(query).results[0]?.key,key,query);
  const first=find('Social Security 2032').results[0];
  assert.equal(first.key,'ssYear');
  assert.match(first.title,/2032/);
  assert.match(first.value,/2034.*67/);
  assert.match(find('SS amount').results[0].value,/21,600/);
  assert.ok(!find('21600').results.length);
  assert.ok(!find('zzzzzz').results.length);
  assert.equal(find('social securty').suggestion,'social security');
});
test('recognize comparison, glossary, tax, stress and navigation requests',()=>{
  const find=fixture();
  for(const query of ['when should I collect?','compare SS ages','should I wait until 70 to claim Social Security?']){
    assert.equal(find(query).results[0]?.kind,'social',query);
  }
  assert.equal(find('Social Security taxes').results[0].tab,'taxReport');
  assert.equal(find('why am I paying taxes on my SS').results[0].tab,'taxReport');
  assert.equal(find('compare retirement ages').results[0].kind,'retirement');
  assert.equal(find('retirement year').results[0].key,'retirementAge');
  assert.equal(find('Enter retirement expenses').results[0].tab,'lifestyle');
  assert.equal(find('taxes').results[0].tab,'taxReport');
  assert.equal(find('credit card').results[0].tab,'debts');
  assert.equal(find('SS cut').results[0].stress,'benefits');
  assert.equal(find('What does COLA mean?').results[0].term,'COLA');
  assert.equal(find('Roth').results[0].tab,'roth');
  assert.equal(find('Working budget').results[0].page,'spending');
  assert.equal(find('inheritance').results[0].section,'Inheritances');
  assert.equal(find('Compare plans').results[0].tab,'savedCompare');
  assert.equal(find('Your home').results[0].section,'Your home');
  const matches=find('Social Security').results;
  const groups=groupResults(matches);
  assert.equal(groups[0].items[0].key,'ssYear');
  assert.equal(new Set(groups.flatMap(g=>g.items.map(i=>i.id))).size,matches.length);
  assert.ok(groups.length>=5);
});
test('route both people by role or name and keep ages tied to their own calendars',()=>{
  const find=fixture(true);
  const best=groupResults(find('SS').results)[0].items;
  assert.deepEqual(best.map(r=>r.owner),['primary','spouse']);
  assert.match(best[0].value,/2034.*67.*66/);
  assert.match(best[1].value,/2037.*70.*69/);
  for(const query of ["wife's Social Security","Robin's SS","partner benefit start year"]){
    assert.equal(find(query).results[0]?.owner,'spouse',query);
  }
  assert.equal(find('Jo Medicare').results[0]?.owner,'primary');
  assert.equal(find('spouse medicare').results[0]?.owner,'spouse');
});
test('calendar years open only existing projections and never set a date implicitly',()=>{
  const rows=[{year:2032,age:65,spouseAge:64}];
  const [result]=predict([],'2032',rows).results;
  assert.equal(result.projectedYear,2032);
  assert.match(result.title,/2032.*65.*64/);
  assert.deepEqual(predict([],'2031',rows).results,[]);
  const find=fixture();
  assert.match(find('SS 2027').results[0].note,/2029 to 2037/);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_INPUTS, parseSettingsText } from '../src/finance/engine.js';
import { fieldLabel, withdrawalOrders } from '../src/finance/fieldLabels.js';
import { accountSections } from '../src/ui/accountSections.js';
import { PLANNER_MENU, workingSection, healthcareHeading, healthcareHelpSection, healthcareShortcut, projectionStartSection } from '../src/ui/navigation.js';
import { pageGuide } from '../src/ui/pageGuides.js';
import { pageLinks } from '../src/ui/pageLinks.js';
import { searchCatalog } from '../src/ui/searchCatalog.js';
import { nextSteps, questionCatalog } from '../src/ui/retirementQuestions.js';
import { predict, searchIndex, groupResults } from '../src/ui/predictiveSearch.js';

function fixture(couple=false) {
  const a={...DEFAULT_INPUTS,currentAge:60,ssIncome:21600,ssAge:67,projectionStartYear:2027,name:'Jo',
    healthcarePre65:0,healthcarePost65:5200,medicareStartMonth:7};
  const b={...a,currentAge:59,ssAge:69,name:'Robin',medicareStartYear:2034,medicareStartMonth:9,healthcarePost65:6800};
  const inputs=couple?{mode:'couple',couple:{primary:a,spouse:b,shared:a}}:a;
  const labels=new Map();
  const medical=[],medicalHelp=[];
  const healthField=(key,owner)=>(/^healthcare/.test(key)?medical:medicalHelp).push({key,owner,page:'spending',label:fieldLabel(key),
    control:{closest:()=>null,value:key==='healthcarePre65'?'':undefined}});
  for(const owner of couple?['primary','spouse']:['individual']) {
    const named=(single,joint)=>couple?inputs.couple[owner].name+': '+joint:single;
    for (const [title,fields] of [
      [named('Pay','pay'),[['salaryIncome','Yearly salary before tax']]],
      [named('Social Security','Social Security'),[['ssYear','Year you start Social Security'],
        ['ssAge','Age you start Social Security'],['ssIncome','Yearly Social Security at full retirement age']]],
      [named('Pension (if you have one)','pension'),[['pensionStartAge','Age your pension starts'],['pensionIncome','Pension per year']]],
    ]) labels.set(title,fields.map(([key,label])=>({owner,page:'income',label,key})));
    labels.set(couple?inputs.couple[owner].name+': ages':'Your ages',[
      {page:'basics',owner,key:'retirementAge',label:'Age you retire'},
    ]);
    labels.set(named('Social Security details','Social Security details'),[
      {page:'taxes',owner,key:'ssClaimMonth',label:'Month your Social Security starts'},
    ]);
    for (const key of ['medicareStartYear','medicareStartMonth','healthcarePre65','healthcarePost65',
      'useHsaPayments','hsaQualifiedExpenses','hsaQualifiedPremiums']) healthField(key,owner);
  }
  for (const key of ['useAcaSubsidyEstimate','acaAnnualPremium','acaBenchmarkPremium','acaCoverageMonths',
    'acaCoverageYear']) healthField(key,couple?'shared':'individual');
  labels.set('Healthcare in retirement',medical);
  labels.set(healthcareHelpSection,medicalHelp);
  labels.set(projectionStartSection,[{page:'basics',owner:couple?'shared':'individual',
    key:'projectionStartYear',label:fieldLabel('projectionStartYear')}]);
  labels.set('Home, mortgage and rent',[{page:'spending',key:'mortgageBalance',label:'What you still owe'}]);
  const catalog=[...searchCatalog({couple,inputs}),...questionCatalog(couple)];
  const index=searchIndex(catalog,labels,inputs);
  return (query,rows)=>predict(index,query,rows);
}

test('the new menu names and previous labels lead to the matching destinations',()=>{
  const oldNames={
    'Your information':'settings-basics','Set up your plan':'settings-basics','Review your plan':'plan',
    'Balances and contributions':'settings-savings','Special situations':'settings-special','Taxes and health':'settings-taxes',
    'Tax & health settings':'settings-taxes','Debts & Loans':'debts',
    Accounts:'accounts','Retirement decision center':'decisions','Annual action plan':'annual',
    'Roth explorer':'roth','Tax dashboard':'taxReport',Healthcare:'healthReport',
    'Portfolio over time':'portfolio','View portfolio by account':'portfolio','Portfolio by account':'portfolio',
    'Account balances over time':'portfolio','Summary: Portfolio over time':'portfolio',
    'Review item':'history','Review items':'history','Review 3 items':'history',
    '1 item to review':'history','3 items to review':'history','Must fix':'history',
    'Scenario center':'center','Economic forecasts':'forecast','Stress tests':'stress',
    'Spending guardrails':'guardrails','Retire sooner or spend more':'compare',
    'Ways to improve your plan':'strategies','What if markets fall?':'risk',
    'Estate and legacy':'estate','Retirement reports':'reports','Customize report':'reports',
    'Try changes':'tool-changes','Ask about this plan':'tool-ai','Beginner view':'help-help','Advanced':'help-help',
    'Save as new':'tool-actions','Delete plan':'tool-actions','Save as PDF':'reports',
    'Save plan':'tool-save','Save changes':'tool-save','Save my plan':'tool-save','Save a copy':'tool-actions',
    'Plan picker':'center','Forecast picker':'forecast',
  };
  for(const couple of [true,false]) {
    const find=fixture(couple);
    for(const [query,id] of Object.entries(oldNames)) assert.equal(find(query).results[0]?.id,id,query);
    for(const [,entries] of PLANNER_MENU) {
      for(const {label,tab,page,section} of entries) {
        const [hit]=find(label).results;
        assert.equal(hit?.tab || hit?.tool,tab,label);
        if (section) assert.equal(hit.section,section,label);
        else if (tab==='settings') assert.equal(hit.page,page,label);
      }
    }
    assert.equal(find('Edit balances & contributions').results[0].page,'savings');
    assert.equal(find('Debts and loans').results[0].tab,'debts');
    assert.equal(find('Review balances').results[0].tab,'accounts');
    assert.equal(find('update balance').results[0].page,'savings');
    assert.equal(find('balances').results[0].tab,'accounts');
    assert.equal(find('mortgage balance').results[0].key,'mortgageBalance');
    assert.equal(find('Will my money last?').results[0].tab,'plan');
    assert.equal(find('All years: Full detail').results[0].table,'full');
    assert.equal(find('All years: Compact view').results[0].table,'compact');
  }
});

test('the first projection year stays distinct from retirement and Social Security in search',()=>{
  for(const couple of [false,true]) {
    const find=fixture(couple);
    for(const query of ['Year your plan starts',projectionStartSection,fieldLabel('projectionStartYear'),'projection start year']) {
      assert.equal(find(query).results[0]?.section,projectionStartSection,query);
    }
    assert.equal(find('retirement age').results[0]?.key,'retirementAge');
    assert.equal(find('Social Security start year').results[0]?.key,'ssYear');
  }
});

test('cash reserve searches open the amount when available or its section when disabled',()=>{
  const {title}=accountSections.reserve;
  for (const couple of [true,false]) {
    const plan={cashReserveFloor:30000};
    const inputs=couple?{mode:'couple',couple:{shared:plan}}:plan;
    for (const enabled of [true,false]) {
      const fields=['cashStrategy',...(enabled?['cashReserveFloor']:[])];
      const labels=new Map([[title,fields.map(key=>({page:'savings',label:fieldLabel(key),key}))]]);
      const index=searchIndex(searchCatalog({couple}),labels,inputs);
      for (const query of ['cash reserve','where do I set up my cash reserve?','cash reserve amount',
        'cash you want to keep untouched','emergency fund','cash floor','cash buffer']) {
        const [first]=predict(index,query).results;
        assert.equal(first?.section,title,query);
        assert.equal(first.key,enabled?'cashReserveFloor':undefined,query);
        if (enabled) assert.equal(first.value,'$30,000');
      }
      assert.equal(predict(index,'What is a cash reserve?').results[0].term,'Cash reserve');
      assert.equal(predict(index,'withdrawal order').results[0].key,'cashStrategy');
      assert.equal(predict(index,'When to spend your cash').results[0].section,title);
    }
  }
});

test('old and current text settings restore the same withdrawal order and cash reserve',()=>{
  const former={cashFirst:'Use cash first (default)',cashLast:'Use cash last',
    proportional:'Use a bit from each account',preserveReserve:'Keep some cash untouched'};
  for (const [key,label] of Object.entries(withdrawalOrders)) {
    for (const text of [
      'Cash Withdrawal Strategy: '+former[key]+'\nMinimum Cash Reserve: $30,000\nAllow Reserve As Last Resort: Yes',
      fieldLabel('cashStrategy')+': '+label+'\n'+fieldLabel('cashReserveFloor')+': $30,000\n'+fieldLabel('allowReserveAsLastResort')+': Yes',
    ]) {
      const {updates}=parseSettingsText(text);
      assert.equal(updates.cashStrategy,key);
      assert.equal(updates.cashReserveFloor,30000);
      assert.equal(updates.allowReserveAsLastResort,true);
    }
  }
});

test('a crash opens the specific first-year loss first and offers simulations beside it',()=>{
  const find=fixture();
  for (const query of ['market cra','test a market crash','market drop','what if the stock market crashes?', 'what if markets crash']) {
    const items=groupResults(find(query).results)[0].items;
    assert.deepEqual(items.map(item=>item.tab),['stress','risk'],query);
    assert.equal(items[0].stress,'crash',query);
    assert.ok(!find(query).results.some(item=>item.stress && item.stress!=='crash'));
  }
  assert.equal(find('market simulations').results[0].tab,'risk');
  assert.equal(find('compare forecasts').results[0].tab,'forecast');
  assert.equal(find('test a range').results[0].mode,'limits');
  assert.equal(find('return order').results[0].mode,'sequence');
});

test('search includes optional section links when their content exists',()=>{
  const catalog=searchCatalog({hasAnchor:()=>true});
  const initial=searchCatalog();
  for (const [tab,links] of Object.entries(pageLinks)) {
    for (const {anchor,label,conditional,couple} of links) {
      if (!conditional || couple) continue;
      const matches=item=>item.tab===tab && item.anchor===anchor;
      assert.equal(initial.some(matches),false,label);
      assert.equal(catalog.find(matches)?.title,label,label);
    }
  }
});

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
test('find projected withdrawals by account under the current and previous headings',()=>{
  const find=fixture();
  for (const query of ['projected withdrawals by account','how expenses are covered','account decisions','why these accounts']) {
    assert.equal(find(query).results[0]?.yearTab,'accounts',query);
  }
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
  assert.equal(find('Home, mortgage and rent').results[0].section,'Home, mortgage and rent');
  const matches=find('Social Security').results;
  const groups=groupResults(matches);
  assert.equal(groups[0].items[0].key,'ssYear');
  assert.equal(new Set(groups.flatMap(g=>g.items.map(i=>i.id))).size,matches.length);
  assert.ok(groups.length>=5);
});
test('healthcare links distinguish the spending form from projected costs',()=>{
  const entry={tab:'settings',page:'spending',section:'Healthcare in retirement'};
  assert.deepEqual(pageGuide('healthReport').next.route,entry);
  assert.deepEqual(nextSteps('healthReport')[0].route,entry);
  for (const couple of [true,false]) {
    const find=fixture(couple);
    const choices=groupResults(find('healthcare').results)[0].items;
    assert.deepEqual(choices.map(item=>item.tab),['healthReport','settings']);
    assert.equal(choices[1].title,healthcareShortcut);
    for(const q of [healthcareShortcut,healthcareHeading,'healthcare costs','Healthcare in retirement',
      'healthcare after I retire','healthcare before and after Medicare','Where do I set my healthcare requirements?',
      'where do I set my healthcare','how can we set up healthcare','healthcare needs',
      'set up healthcare','healthcare setup','healthcare settings']) {
      const [first]=find(q).results;
      assert.ok(first,q);
      const {tab,page,section,title,key}=first;
      assert.deepEqual({tab,page,section},entry,q);
      assert.equal(title,healthcareShortcut,q);
      assert.equal(key,undefined,q);
    }
    for(const q of ['projected healthcare costs','healthcare projections','projected Medicare costs','Medicare costs by year',
      'review healthcare costs','see medical costs after Medicare','projected costs before Medicare']) {
      assert.equal(find(q).results[0].tab,'healthReport',q);
    }
  }
});
test('distinguish retired months before and with Medicare, working costs and projected costs',()=>{
  const find=fixture();
  for (const [key,queries] of Object.entries({
    healthcarePre65:['healthcare before Medicare','pre-Medicare premiums','pre-Medicare','premedicare','COBRA premiums','insurance before I turn 65','before Medicare starts','where do I put my pre-Medicare costs',
      'out of pocket costs before Medicare','insurance between retirement and Medicare'],
    healthcarePost65:['healthcare after Medicare','medical costs after Medicare','Medicare costs','post medicare','healthcare after 65','with Medicare','costs on Medicare','Medicare monthly premiums',
      'Part B premiums','Medigap','Yearly healthcare costs from Medicare enrollment','yearly healthcare costs from 65'],
    medicareStartYear:['when does Medicare take over','when does Medicare coverage start','Medicare enrollment year','when do I go on Medicare'],
    medicareStartMonth:['Medicare enrollment month','change my Medicare start month'],
    useAcaSubsidyEstimate:['help paying for Marketplace insurance','Marketplace premium assistance before Medicare','ACA subsidy'],
    acaAnnualPremium:['ACA premium','Yearly price of your health plan'],
    acaBenchmarkPremium:['second cheapest Silver plan','Marketplace benchmark premium'],
    useHsaPayments:['turn off HSA payments','disable HSA payments'],
    hsaQualifiedExpenses:['HSA payments','HSA medical bills'],
    hsaQualifiedPremiums:['HSA insurance premiums'],
  })) {
    for(const q of queries) {
      const first=find(q).results[0];
      assert.equal(first?.key,key,q);
      assert.equal(first.page,'spending',q);
      assert.equal(first.section,/^healthcare/.test(key)?'Healthcare in retirement':healthcareHelpSection,q);
    }
  }
  assert.equal(find('health insurance before retirement').results[0].section,workingSection);
  assert.equal(find('how do I estimate healthcare costs').results[0].id,'healthcare-example');
  assert.equal(find('health insurance example').results[0].id,'healthcare-example');
  assert.equal(find('what to include in healthcare costs').results[0].id,'healthcare-example');
  assert.equal(find('Choose what to include').results[0].budgetPart,'level');
  const results=find('health insurance in retirement').results;
  assert.equal(results[0].section,'Healthcare in retirement');
  assert.deepEqual(results.slice(1,3).map(r=>r.key),['healthcarePre65','healthcarePost65']);
  assert.equal(results[1].value,'Not entered');
  assert.match(results[1].note,/through June 2032/);
  assert.match(results[2].note,/Starting July 2032/);
  assert.ok(!find('Medicare premium assistance').results.some(r=>r.key==='useAcaSubsidyEstimate'));
  assert.equal(find('compare Medicare costs').results[0].id,'healthReport-1');
  assert.equal(find('review healthcare costs').results[0].tab,'healthReport');
  assert.equal(find('Medicare surcharge').results[0].id,'healthReport-2');
  assert.equal(find('what is Medicare').results[0].term,'Medicare');
});
test('Medicare previews use each person’s start date, retirement costs and the shared calendar',()=>{
  const find=fixture(true);
  for (const [q,key] of [['healthcare before Medicare','healthcarePre65'],['medical costs after Medicare','healthcarePost65']]) {
    const choices=groupResults(find(q).results)[0].items;
    assert.deepEqual(choices.map(i=>[i.who,i.key]),[['Jo',key],['Robin',key]]);
    assert.ok(choices.every(i=>i.area==='Spending › '+healthcareHeading));
  }
  assert.equal(find('Robin pre-Medicare premiums').results[0].owner,'spouse');
  assert.equal(find('Jo medical costs after Medicare').results[0].owner,'primary');
  const dates=groupResults(find('Medicare').results)[0].items;
  assert.deepEqual(dates.map(i=>i.owner),['primary','spouse']);
  assert.match(dates[0].value,/July 2032.*65.*64.*default/);
  assert.match(dates[1].value,/September 2034.*67.*66/);
  const spouse=find("Robin's Medicare premiums").results[0];
  assert.match(spouse.value,/6,800/);
  assert.match(spouse.note,/September 2034.*67.*66/);
  assert.equal(find('wife’s pre-Medicare costs').results[0].owner,'spouse');
  assert.equal(find('Jo Medicare month').results[0].value,'July');
  assert.equal(find('ACA premium').results[0].owner,'shared');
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
  const search=fixture();
  const inYear=query=>search(query,rows).results;
  assert.deepEqual([inYear('taxes in 2032')[0].projectedYear,inYear('taxes in 2032')[0].yearTab],[2032,'taxes']);
  assert.equal(inYear('withdrawals 2032')[0].yearTab,'accounts');
  assert.equal(inYear('Social Security 2032')[0].key,'ssYear');
  assert.equal(inYear('Social Security 2032').at(-1).projectedYear,2032);
  assert.ok(!inYear('taxes in 2031').some(item=>item.projectedYear));
  const find=fixture();
  assert.match(find('SS 2027').results[0].note,/2029 to 2037/);
});

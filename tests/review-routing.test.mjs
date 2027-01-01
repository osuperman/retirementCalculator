import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { DEFAULT_INPUTS, normalizeInputs, parseSettingsText, simulatePlan, updatePerson } from '../src/finance/engine.js';
import { fieldLabel, hasFieldLabel } from '../src/finance/fieldLabels.js';
import { inputError, inputProblem } from '../src/finance/inputValidation.js';
import { newInheritance } from '../src/finance/inheritances.js';
import { zero, couple } from './fixtures.mjs';
import { buildReviewItems, fieldReviews, rules, startYearReview } from '../src/ui/reviewModel.js';
import { baselineChanges } from '../src/ui/baselineChanges.js';
import { changeGroups } from '../src/ui/changeEffects.js';

test('notice routing retains exact fallback and highlights only requested fields', () => {
  const message = 'The year you first put money in a Roth IRA is missing. We assume it is the first year of this plan.';
  const items = buildReviewItems([message]);
  assert.equal(items[0].message, message);
  assert.equal(fieldReviews(items, 'individual', 'rothFirstContributionYear').length, 1);
  assert.equal(fieldReviews(items, 'individual', 'medicareStartYear').length, 0);
});
test('couple review routes owner facts separately and MAGI to household', () => {
  const inputs = {mode:'couple',couple:{primary:{name:'Alex'},spouse:{name:'Sam'}}};
  const items = buildReviewItems(['Sam: Your HSA health plan is not entered. New HSA contributions are not counted yet.', 'Alex: Your income for one or both of the last two years is missing.'], inputs);
  assert.equal(fieldReviews(items, 'spouse', 'hsaCoverage').length, 1);
  assert.equal(fieldReviews(items, 'primary', 'hsaCoverage').length, 0);
  assert.equal(fieldReviews(items, 'shared', 'historicalMagi').length, 1);
});
test('only selected inheritances with no amount prompt a review, without blocking or changing the projection', () => {
  const entry = {...newInheritance('cash'), date:'2026-01-01'};
  for (const owner of ['individual','shared']) {
    const plan = inheritances => owner==='shared'
      ? {mode:'couple',couple:couple({}, {}, {inheritances})} : {...zero,inheritances};
    const reviews = inputs => {
      const {modelNotices,calculationValid}=simulatePlan(inputs).summary;
      assert.equal(calculationValid,true);
      return fieldReviews(buildReviewItems(modelNotices,inputs),owner,'inheritanceAmount');
    };
    const missing=plan([entry,newInheritance('retirement')]);
    assert.equal(inputError(missing),null);
    assert.deepEqual(simulatePlan(missing).yearlyData,simulatePlan(plan([])).yearlyData);
    const items=reviews(missing);
    assert.equal(items.length,1);
    assert.equal(items[0].blocking,false);
    assert.equal(reviews(plan([{...entry,included:false}])).length,0);
    assert.equal(reviews(plan([{...entry,amount:1000}])).length,0);
    assert.equal(reviews(plan([])).length,0);
  }
});
test('duplicate owner names offer both locations without silently choosing a spouse', () => {
  const inputs = {mode:'couple',couple:{primary:{name:'Alex'},spouse:{name:'Alex'}}};
  const [item] = buildReviewItems(['Alex: Your HSA health plan is not entered. New HSA contributions are not counted yet.'], inputs);
  assert.deepEqual(item.targets.map(t=>t.owner), ['primary','spouse']);
  assert.deepEqual(item.targets.map(t=>t.name), ['Alex (Primary)','Alex (Spouse)']);
  assert.match(item.hint,/^Alex: /);
});
test('unknown and annual calculation notices are never dropped or mislabeled as missing fields', () => {
  const items = buildReviewItems(['New policy warning', '2040: Calculation did not converge']);
  assert.equal(items.length, 2);
  assert.deepEqual(items[0].targets, []);
  assert.equal(items[1].year, 2040);
});
test('every routing rule matches a notice the planner really shows', () => {
  const policy = readFileSync(new URL('../src/finance/policy.js', import.meta.url), 'utf8');
  for (const [prefix] of rules) assert.ok(policy.includes(`'${prefix}`), prefix);
});

test('details that stop the plan come first and are marked', () => {
  const inputs = normalizeInputs({ ...DEFAULT_INPUTS, useSepp: true });
  const { modelNotices, blockers } = simulatePlan(inputs).summary;
  const items = buildReviewItems(modelNotices, inputs, blockers);
  assert.ok(items.length > 1);
  assert.match(items[0].message, /^Early payments \(SEPP\) need.*can’t work out your plan/);
  assert.deepEqual(items.map(item => Boolean(item.blocking)), items.map((_, index) => index === 0));
});

test('every saved field has a plain on-screen name for error messages', () => {
  const normalized = normalizeInputs({ ...DEFAULT_INPUTS, mode: 'couple' });
  const keys = [DEFAULT_INPUTS, normalized.couple.primary, normalized.couple.shared].flatMap(Object.keys);
  const missing = [...new Set(keys)].filter(key => !['couple', 'scenarioVersion'].includes(key) && !hasFieldLabel(key));
  assert.deepEqual(missing, []);
  assert.match(inputError({ ...DEFAULT_INPUTS, taxableBasisPct: 3 }), /“How much of the brokerage account is money you put in”/);
});

test('early payments with impossible dates are marked as stopping the plan', () => {
  const inputs = normalizeInputs({ ...DEFAULT_INPUTS, projectionStartYear: 2026, useSepp: true, birthDate: '1966-02-01', seppStartDate: '2027-03-01', seppAccountAmount: 100000 });
  const { modelNotices, blockers } = simulatePlan(inputs).summary;
  const [first] = buildReviewItems(modelNotices, inputs, blockers);
  assert.ok(first.blocking && first.message.startsWith('New early payments (SEPP) must start'));
});

test('the old leftover-pay rule is raised only while someone still works', () => {
  const notices = over => simulatePlan(normalizeInputs({ ...DEFAULT_INPUTS, workingBudgetVersion: 1, ...over })).summary.modelNotices;
  const old = message => message.startsWith('This saved plan uses an older rule');
  assert.ok(notices({}).some(old));
  assert.ok(!notices({ currentAge: 66, retirementAge: 60 }).some(old));
});

test('healthcare notices distinguish HSA payments from the yearly costs and incomplete Marketplace details', () => {
  const plan = {...zero,currentAge:52,retirementAge:52,balanceHsa:10000,healthcarePre65:18000,healthcarePost65:10000};
  const reviews = inputs => buildReviewItems(simulatePlan(inputs).summary.modelNotices,inputs);
  const [hsa] = fieldReviews(reviews(plan),'individual','hsaQualifiedExpenses');
  assert.match(hsa.action,/HSA payments/);
  assert.match(hsa.hint,/tax-free/);
  assert.equal(fieldReviews(reviews({...plan,hsaQualifiedExpenses:300}),'individual','hsaQualifiedExpenses').length,0);
  assert.ok(hsa.hint.includes(fieldLabel('useHsaPayments')));
  assert.equal(fieldReviews(reviews({...plan,useHsaPayments:false}),'individual','hsaQualifiedExpenses').length,0);
  assert.match(inputError({...plan,useHsaPayments:'no'}),/Pay some healthcare costs from an HSA/);
  assert.equal(inputProblem({...plan,hsaQualifiedPremiums:-5}).field,'hsaQualifiedPremiums');
  assert.equal(inputProblem({...plan,hsaQualifiedPremiums:-5,useHsaPayments:false}),null);
  assert.equal(inputProblem({...plan,hsaQualifiedPremiums:'5',useHsaPayments:false}).field,'hsaQualifiedPremiums');
  const marketplace = {...plan,useAcaSubsidyEstimate:true,acaEligible:true,acaAnnualPremium:8000,acaBenchmarkPremium:0};
  const [premium] = fieldReviews(reviews(marketplace),'individual','acaBenchmarkPremium');
  assert.equal(premium.targets[0].fields[0],'acaBenchmarkPremium');
  assert.match(premium.action,/benchmark premium/i);
  assert.equal(fieldReviews(reviews(marketplace),'individual','acaEligible').length,0);
  assert.equal(fieldReviews(reviews({...marketplace,acaBenchmarkPremium:5000}),'individual','acaBenchmarkPremium').length,0);
});

test('early payments lead to the remaining missing entry and leave completed fields alone', () => {
  const plan = {...zero,useSepp:true,birthDate:'1975-01-01',seppStartDate:'2029-02-01',seppAccountAmount:0};
  const {modelNotices,blockers} = simulatePlan(plan).summary;
  const [item] = buildReviewItems(modelNotices,plan,blockers);
  assert.equal(item.blocking,true);
  assert.deepEqual(item.targets[0].fields,['seppAccountAmount']);
  assert.match(item.action,/account amount/i);
});

test('a change to past early payments keeps a recorded zero and offers a way to correct the year',()=>{
  const plan={...zero,useSepp:false,seppModificationYear:2028,seppRecaptureTax:0,seppRecaptureInterest:null};
  const {modelNotices,blockers}=simulatePlan(plan).summary;
  const [item]=buildReviewItems(modelNotices,plan,blockers);
  assert.equal(item.blocking,true);
  assert.deepEqual(item.targets[0].fields,['seppRecaptureInterest']);
  assert.deepEqual(item.targets[0].links.map(link=>link.field),['seppRecaptureInterest','seppModificationYear']);
  assert.match(item.action,/interest/);
  assert.match(item.hint,/clear the year/i);
  assert.deepEqual(simulatePlan({...plan,seppRecaptureInterest:0}).summary.blockers,[]);
});

test('an informational note about early payments stays separate from a required date correction',()=>{
  const [required,info]=buildReviewItems(['Early payments (SEPP) follow different rules after a death.',
    'New early payments (SEPP) must start between ages 18 and 59.'],zero,[{owner:'individual',fields:['seppStartDate']}]);
  assert.equal(required.blocking,true);
  assert.equal(info.blocking,false);
  assert.equal(info.informational,true);
  assert.notEqual(required.topic,info.topic);
});

test('validation keeps the precise field, person and Roth row with the correction', () => {
  const plan={mode:'couple',couple:couple({name:'Pat'},{name:'Lee',ssBirthMonth:13})};
  const issue=inputProblem(plan);
  assert.match(issue.message,/Lee.*1 to 12.*Birth month/);
  assert.equal(issue.owner,'spouse');
  assert.equal(issue.field,'ssBirthMonth');
  const person=plan.couple.spouse;
  person.ssBirthMonth=12;
  assert.equal(inputProblem(plan),null);
  person.rothConversions=[{year:2021,amount:200},{year:2022,amount:400,taxableAmount:401}];
  const tax=inputProblem(plan);
  assert.equal(tax.index,1);
  assert.equal(tax.part,'taxableAmount');
  assert.match(tax.message,/Lee.*part you paid tax on/);
  person.rothConversions[1].taxableAmount=400;
  assert.equal(inputProblem(plan),null);
  person.rothConversions[1].year=2021;
  assert.equal(inputProblem(plan).part,'year');
  assert.equal(inputProblem(plan).owner,'spouse');
});

test('an informational notice can open the first affected year without inventing a field',()=>{
  const notice='In some years we withdraw slightly more than you need because of how a tax limit works. The extra stays in your plan.';
  const [item]=buildReviewItems([notice],zero,[],[{year:2027},{year:2028,taxStep:true}]);
  assert.equal(item.year,2028);
  assert.equal(item.topic,'Extra withdrawals for taxes');
  assert.equal(item.informational,true);
  assert.match(item.hint,/no change|nothing to change/i);
  assert.match(item.action,/withdrawals for taxes in 2028/);
  assert.deepEqual(item.targets,[]);
  assert.equal(buildReviewItems([notice],zero)[0].year,undefined);
});

test('workplace and Roth reviews explain their assumptions and identify the actual settings',()=>{
  const plan={...zero,currentAge:52,retirementAge:52,planThroughAge:90,projectionStartYear:2027,
    balance401k:1000000,currentEmployerPlan:false,balanceRoth:200000,rothFirstContributionYear:null,
    baseExpenses:15000,healthcarePre65:18000,healthcarePost65:10000,balanceHsa:3500};
  const reviews=inputs=>{
    const {summary,yearlyData}=simulatePlan(inputs);
    return buildReviewItems(summary.modelNotices,inputs,summary.blockers,yearlyData);
  };
  const original=structuredClone(plan);
  const items=reviews(plan);
  assert.deepEqual(items.map(item=>item.topic),['Workplace retirement plan','First Roth IRA contribution year','HSA payments']);
  assert.equal(items.some(item=>item.informational || item.blocking),false);
  const [work,roth]=items;
  assert.match(work.hint,/previous employer/);
  assert.match(work.hint,/10% early-withdrawal penalty/);
  assert.match(work.hint,/leave .*clear/i);
  assert.match(work.action,/401\(k\).*employer/i);
  assert.deepEqual(work.targets[0].fields,['currentEmployerPlan']);
  assert.match(roth.hint,/first year.*plan/i);
  assert.match(roth.hint,/tax/i);
  assert.deepEqual(roth.targets[0].fields,['rothFirstContributionYear']);
  assert.deepEqual(plan,original);
  assert.deepEqual(reviews({...plan,rothFirstContributionYear:2005}).map(item=>item.topic),[work.topic,'HSA payments']);
  assert.deepEqual(reviews({...plan,currentEmployerPlan:true,rothFirstContributionYear:2005,hsaQualifiedExpenses:500}),[]);
});

test('all review topics name the subject separately from the action and identify unresolved years',()=>{
  const items=buildReviewItems(rules.map(([prefix])=>prefix),zero);
  for (const item of items) {
    assert.ok(item.topic,item.message);
    assert.notEqual(item.topic,item.action);
    assert.equal(typeof item.informational,'boolean');
  }
  const [tax,medicare,marketplace]=buildReviewItems([
    '2030: We could not work out the exact tax for this year.',
    '2031: We could not work out the Medicare surcharge for this year.',
    '2032: We could not work out Marketplace premium assistance for this year, so we used the full premium.',
  ]);
  for (const item of [tax,medicare,marketplace]) {
    assert.ok(item.topic.includes(String(item.year)));
    assert.deepEqual(item.targets,[]);
    assert.equal(item.informational,true);
  }
  assert.match(medicare.topic,/Medicare/);
  assert.match(marketplace.topic,/Marketplace/);
});

test('review guidance respects the affected owner and offers the opt-out control after the missing entry',()=>{
  const plan={mode:'couple',couple:couple({name:'Alex'},{name:'Lee'},{useAcaSubsidyEstimate:true,acaEligible:true,acaAnnualPremium:12000,acaBenchmarkPremium:0})};
  const [market,work]=buildReviewItems(['Lee: Money in a past employer’s plan','Marketplace premium assistance is on'],plan,
    [{owner:'shared',fields:['acaBenchmarkPremium']}]);
  assert.equal(market.blocking,true);
  assert.equal(market.informational,false);
  assert.equal(market.targets[0].owner,'shared');
  assert.deepEqual(market.targets[0].links.map(link=>link.field),['acaBenchmarkPremium','useAcaSubsidyEstimate']);
  assert.match(work.hint,/^Lee/);
  assert.equal(work.targets[0].owner,'spouse');
  assert.equal(work.blocking,false);
});

// The alert's field, the box that confirms it, a plan that raises it, and an edit that needs a new answer.
const confirmations = [
  ['currentEmployerPlan','pastPlanPenaltyChecked',{currentAge:56,retirementAge:56,planThroughAge:60,balance401k:100000,
    baseExpenses:10000,currentEmployerPlan:false},{currentEmployerPlan:false}],
  ['ssMonthlyEarnings','evenPayChecked',{currentAge:63,retirementAge:63,planThroughAge:66,ssAge:62,ssIncome:24000,
    partTimeIncome:40000,partTimeYears:3},{ssMonthlyEarnings:{2027:Array(12).fill(0)}}],
  ['rmdStartAge','rmdAgeChecked',{currentAge:71,retirementAge:71,planThroughAge:76,balanceTradIra:200000,
    rmdStartAge:72,rmdOverride:true},{rmdStartAge:74}],
];
const alerts = (inputs,owner,field) => fieldReviews(buildReviewItems(simulatePlan(inputs).summary.modelNotices,inputs),owner,field);

test('confirming an assumption clears its alert without changing the plan', () => {
  for (const [field,box,facts] of confirmations) {
    const plan = {...zero,...facts};
    const [item] = alerts(plan,'individual',field);
    assert.ok(item.hint.includes('“'+fieldLabel(box)+'”'),field+' names the box that clears it');
    const confirmed = {...plan,[box]:true};
    assert.equal(inputError(confirmed),null);
    assert.equal(alerts(confirmed,'individual',field).length,0,field);
    assert.deepEqual(simulatePlan(confirmed).yearlyData,simulatePlan(plan).yearlyData);
    assert.ok(inputError({...plan,[box]:'yes'}).includes(fieldLabel(box)));
    // An older saved plan has no answer yet, so it still asks.
    const older = {...plan}; delete older[box];
    assert.equal(alerts(normalizeInputs(older),'individual',field).length,1);
  }
});

test('one person’s confirmation leaves the other person’s alert open', () => {
  for (const [field,box,facts] of confirmations) {
    const plan = {mode:'couple',couple:couple({...facts,name:'Pat',[box]:true},{...facts,name:'Lee'})};
    assert.equal(alerts(plan,'primary',field).length,0,field);
    assert.equal(alerts(plan,'spouse',field).length,1,field);
  }
});

test('a new entry needs a new confirmation, and undo restores both', () => {
  for (const [field,box,facts,edit] of confirmations) {
    const plan = {...zero,...facts,[box]:true};
    assert.equal(updatePerson(plan,{baseExpenses:12000})[box],true);
    const edited = updatePerson(plan,edit);
    assert.equal(edited[box],false,field);
    const group = changeGroups([...baselineChanges(plan,edited)]).find(g=>g.fields.includes(box));
    assert.ok(group.fields.includes(field),field+' and its answer are undone together');
  }
  const manual = {...zero,...confirmations[2][2],rmdAgeChecked:true};
  assert.equal(updatePerson(manual,{currentAge:60}).rmdAgeChecked,false);
  assert.equal(parseSettingsText('RMD Start Age: 74',manual).updates.rmdAgeChecked,false);
});

const working = {currentAge:58,planThroughAge:72,balanceCash:900000,ssIncome:24000,salaryConfirmed:true,projectionStartYear:2026};
const payAlert = (inputs,owner='individual') => alerts(inputs,owner,'ssMonthlyEarnings').length;

test('the Social Security pay alert appears only when pay and benefits overlap before full retirement age', () => {
  const salary = {salaryIncome:60000};
  const partTime = {partTimeIncome:60000};
  for (const [expected,why,facts] of [
    [0,'stops work at 62, benefits at 67',{...salary,retirementAge:62,ssAge:67}],
    [1,'stops work at 65, benefits at 62',{...salary,retirementAge:65,ssAge:62}],
    [0,'both change in July',{...salary,retirementAge:64,retirementMonth:7,ssAge:64,ssClaimMonth:7}],
    [1,'benefits start one month before work stops',{...salary,retirementAge:64,retirementMonth:7,ssAge:64,ssClaimMonth:6}],
    [0,'works past full retirement age, benefits from 67',{...salary,retirementAge:70,ssAge:67}],
    [1,'benefits start in January and the 67th birthday is in June',{...salary,retirementAge:70,ssAge:67,ssBirthMonth:6}],
    [0,'part-time work ends as benefits start',{...partTime,retirementAge:62,partTimeYears:2,ssAge:64}],
    [1,'part-time work continues for a year',{...partTime,retirementAge:62,partTimeYears:3,ssAge:64}],
    [1,'part-time pay ends in June, but the plan spreads it past a September start',
      {...partTime,retirementAge:62,retirementMonth:7,partTimeYears:2,ssAge:64,ssClaimMonth:9}],
    // Born in 1959, so full retirement age is 66 and 10 months.
    [1,'turns 67 in December and works this year',{...salary,currentAge:67,retirementAge:69,ssAge:66,ssBirthMonth:12}],
    [0,'turned 67 in January and still works',{...salary,currentAge:67,retirementAge:69,ssAge:66,ssBirthMonth:1}],
    [0,'has no Social Security benefit',{...salary,retirementAge:65,ssAge:62,ssIncome:0}],
    [0,'part-time pay with no years of work',{...partTime,retirementAge:62,partTimeYears:0,ssAge:62}],
  ]) assert.equal(payAlert({...zero,...working,...facts}),expected,why);
});

test('the Social Security pay alert matches whether pay can change the projected benefit', () => {
  const benefits = plan => simulatePlan(plan).yearlyData.map(row=>row.ss);
  let shown = 0, hidden = 0;
  for (const currentAge of [58,64,67]) for (const retirementAge of [62,64,66,68]) for (const retirementMonth of [1,7])
    for (const ssAge of [62,64,66,67]) for (const ssClaimMonth of [1,9]) for (const ssBirthMonth of [1,6]) for (const job of ['salaryIncome','partTimeIncome']) {
      const facts = {currentAge,retirementAge,retirementMonth,ssAge,ssClaimMonth,ssBirthMonth,partTimeYears:2};
      const plan = pay => ({...zero,...working,...facts,[job]:pay});
      // $1 is always under the limit. $5 million is over it even for one month.
      const changes = !isDeepStrictEqual(benefits(plan(1)),benefits(plan(5e6)));
      assert.equal(payAlert(plan(5e6)),Number(changes),JSON.stringify({...facts,job}));
      if (changes) shown++; else hidden++;
    }
  assert.ok(shown>50 && hidden>50);
});

test('the Social Security pay alert covers survivor benefits and stays with the person who works', () => {
  const plan = (primary,spouse={}) => ({mode:'couple',couple:couple(
    {...working,name:'Pat',retirementAge:65,ssAge:67,salaryIncome:60000,...primary},
    {...working,name:'Lee',retirementAge:58,ssAge:62,...spouse},{balanceCash:900000})});
  assert.equal(payAlert(plan({}),'primary'),0);
  assert.equal(payAlert(plan({}),'spouse'),0);
  assert.equal(payAlert(plan({ssAge:62}),'primary'),1);
  assert.equal(payAlert(plan({ssAge:62}),'spouse'),0);
  // Pat turns 60 in 2028 and can get a survivor benefit from then, long before their own at 67.
  const widowed = plan({},{deathYear:2027,spouseInheritance:'own'});
  assert.equal(payAlert(widowed,'primary'),1);
  assert.equal(payAlert(plan({survivorSsAge:66},{deathYear:2027,spouseInheritance:'own'}),'primary'),0);
  // A person who dies before their benefits start never has both.
  assert.equal(payAlert(plan({ssAge:62,deathYear:2029,spouseInheritance:'own'}),'primary'),0);
});

test('the Social Security pay alert covers a spousal benefit with no benefit of one’s own', () => {
  // Pat is 63, claims at 62 and has no record. Lee is 67 in 2026 and can support a spousal benefit.
  const plan = (primary,spouse={},pay=60000) => ({mode:'couple',couple:couple(
    {...working,name:'Pat',currentAge:63,retirementAge:66,ssAge:62,ssIncome:0,salaryIncome:pay,...primary},
    {...working,name:'Lee',currentAge:67,retirementAge:67,ssAge:67,...spouse},{balanceCash:900000})});
  const first = inputs => simulatePlan(inputs).yearlyData[0].ss;
  assert.ok(first(plan({},{},200000))<first(plan({},{},1)),'pay lowers the projected household benefit');
  assert.equal(payAlert(plan({}),'primary'),1);
  assert.equal(payAlert(plan({}),'spouse'),0);
  assert.equal(payAlert(plan({ssIncludesSpousal:true}),'primary'),0);
  // Lee waits until 70, in 2029, when Pat has stopped work.
  assert.equal(payAlert(plan({},{ssAge:70}),'primary'),0);
  assert.equal(payAlert(plan({},{ssIncome:0}),'primary'),0);
  // Lee dies in 2026. Pat’s survivor benefit waits until 66, or is entered as $0.
  const widowed = {deathYear:2026,deathMonth:1,spouseInheritance:'own'};
  assert.equal(payAlert(plan({},widowed),'primary'),1);
  assert.equal(payAlert(plan({survivorSsAge:66},widowed),'primary'),0);
  assert.equal(payAlert(plan({survivorSsAnnual:0},widowed),'primary'),0);
});

test('a plan from an earlier year asks for the year, ages and balances together',()=>{
  const plan={mode:'single',projectionStartYear:2026,currentAge:45};
  assert.deepEqual(startYearReview(plan,2026),[]);
  assert.deepEqual(startYearReview({...plan,projectionStartYear:2028},2027),[]);
  const [item]=startYearReview(plan,2027);
  assert.equal(item.topic,'Update for 2027');
  assert.equal(item.blocking,false);
  assert.match(item.message,/^This plan starts in 2026\./);
  // One button opens the window that holds all three, and both sections still show the reminder.
  assert.deepEqual([item.tool,item.action],['newYear','Update my plan for 2027']);
  assert.deepEqual(item.targets.map(t=>[t.owner,...t.fields]),
    [['individual','projectionStartYear'],['individual','currentAge']]);
  const couple={mode:'couple',couple:{shared:{projectionStartYear:2026},primary:{name:'Ana'},spouse:{name:'Ben'}}};
  const [both]=startYearReview(couple,2028);
  assert.deepEqual(both.targets.map(t=>[t.owner,...t.fields]),
    [['shared','projectionStartYear'],['primary','currentAge'],['spouse','currentAge']]);
});

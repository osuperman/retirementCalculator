import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_INPUTS, normalizeInputs, simulatePlan } from '../src/finance/engine.js';
import { hasFieldLabel } from '../src/finance/fieldLabels.js';
import { inputError, inputProblem } from '../src/finance/inputValidation.js';
import { newInheritance } from '../src/finance/inheritances.js';
import { zero, couple } from './fixtures.mjs';
import { buildReviewItems, fieldReviews, rules } from '../src/ui/reviewModel.js';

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
  assert.match(item.hint,/^Alex · /);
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
  const inputs = normalizeInputs({ ...DEFAULT_INPUTS, useSepp: true, birthDate: '1966-02-01', seppStartDate: '2027-03-01', seppAccountAmount: 100000 });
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

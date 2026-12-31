import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {simulatePlan,runMonteCarlo,DEFAULT_INPUTS,DEFAULT_COUPLE_INPUTS as C} from '../src/finance/engine.js';

const D={...DEFAULT_INPUTS,projectionStartYear:2026};

const couple=(shared={},primary={},spouse={})=>({mode:'couple',couple:{...C,shared:{...C.shared,projectionStartYear:2026,...shared},primary:{...C.primary,...primary},spouse:{...C.spouse,...spouse}}});
const aca={useAcaSubsidyEstimate:true,acaEligible:true,acaAnnualPremium:9000,acaBenchmarkPremium:9000};
const sepp={useSepp:true,birthDate:'1985-01-01',seppStartDate:'2041-01-01',seppAccountAmount:100000};
const cases=[
  ['nothing blocks the default',D,[]],
  ['nothing blocks the default couple',couple(),[]],
  ['old salary rule',{...D,workingBudgetVersion:1},['individual.workingBudgetVersion']],
  ['old salary rule, couple',couple({workingBudgetVersion:1}),['shared.workingBudgetVersion']],
  ['every missing marketplace input',{...D,useAcaSubsidyEstimate:true,acaEligible:false,acaAnnualPremium:0,acaBenchmarkPremium:0},['individual.acaEligible','individual.acaAnnualPremium','individual.acaBenchmarkPremium']],
  ['one missing marketplace input',{...D,...aca,acaBenchmarkPremium:0},['individual.acaBenchmarkPremium']],
  ['complete marketplace inputs',{...D,...aca},[]],
  ['missing SEPP facts',{...D,...sepp,birthDate:'',seppStartDate:'',seppAccountAmount:0},['individual.birthDate','individual.seppStartDate','individual.seppAccountAmount']],
  ['complete SEPP',{...D,...sepp},[]],
  ['SEPP starting too late',{...D,...sepp,seppStartDate:'2050-01-01'},['individual.seppStartDate']],
  ['SEPP rate above the limit',{...D,...sepp,seppRate:.07},['individual.seppRateCeiling']],
  ['existing SEPP without its payment',{...D,...sepp,seppStartDate:'2020-01-01'},['individual.seppAnnualPayment']],
  ['SEPP change without its costs',{...D,seppModificationYear:2045},['individual.seppRecaptureTax','individual.seppRecaptureInterest']],
  ['spouse SEPP names the spouse',couple({},{},{useSepp:true,birthDate:'1980-01-01',seppStartDate:'2035-01-01',seppAccountAmount:0}),['spouse.seppAccountAmount']],
  ['unconfirmed survivor election',couple({},{deathYear:2050},{}),['primary.spouseInheritance']],
];
for (const [name,input,expected] of cases) test(name,()=>{
  const {summary}=simulatePlan(input);
  assert.deepEqual(summary.blockers.map(b=>`${b.owner}.${b.fields[0]}`),expected);
  assert.equal(summary.blocked,expected.length>0);
  const run=runMonteCarlo(input,3);
  assert.deepEqual(run.blockers,summary.blockers);
  if (expected.length) assert.equal(run.invalidRunCount,3);
});

test('every link target exists as a settings field',()=>{
  const source=['../src/FinancialDetails.jsx','../src/ui/AccountRules.jsx','../src/ui/WorkingBudget.jsx'].map(f=>readFileSync(new URL(f,import.meta.url),'utf8')).join('');
  for (const [,,expected] of cases) for (const id of expected) assert.match(source,new RegExp(`['"]${id.split('.')[1]}['"]`),id);
});

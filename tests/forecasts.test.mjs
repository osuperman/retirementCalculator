import test from 'node:test';
import assert from 'node:assert/strict';
import { computeShortfallInfo, DEFAULT_INPUTS, getDisplayInputs, normalizeInputs, simulatePlan } from '../src/finance/engine.js';
import { inputError } from '../src/finance/inputValidation.js';
import { applyForecast, defaultProfiles, editRate, forecastEdits, forecastOutcome, salePreview } from '../src/ui/forecasts.js';

const single = normalizeInputs(DEFAULT_INPUTS);
const couple = normalizeInputs({...DEFAULT_INPUTS, mode:'couple'});

test('a forecast copy uses edited rates, including zero and cleared optional rates, without modifying the original',()=>{
  const profiles={custom:{inflation:.04,preReturn:.02,healthInflation:.07}};
  const edits=forecastEdits(profiles,'custom',{inflation:'6.8',healthInflation:'',cashReturn:'0',homeValue:'150000'});
  assert.deepEqual(edits.custom,{inflation:.068,preReturn:.02,cashReturn:0,healthInflation:null,homeValue:150000});
  for (const original of [single,couple]) {
    const source=getDisplayInputs(applyForecast(original,'custom',edits));
    assert.equal(source.inflation,.068);
    assert.equal(source.cashReturn,0);
    assert.equal(defaultProfiles(source).expected.healthInflation,null);
    assert.equal(getDisplayInputs(original).inflation,.03);
  }
  assert.equal(profiles.custom.inflation,.04);
});

test('incomplete or out-of-range rates cannot fall back to an older saved rate',()=>{
  for (const draft of [{inflation:''},{inflation:'-100'},{preReturn:'101'},{cashReturn:'-'},
    {homeValue:'-5'},{ssCola:'-1'},{healthInflation:null}]) {
    assert.equal(forecastEdits({custom:{inflation:.03}},'custom',draft),null);
  }
});

for (const plan of [single, couple]) {
  test(plan.mode + ' expected and untouched custom forecasts preserve baseline exactly', () => {
    const copy = structuredClone(plan);
    const profiles = defaultProfiles(plan);
    assert.equal(applyForecast(plan, 'expected', {expected:{inflation:.08}}), plan);
    assert.equal(applyForecast(plan, 'custom', null), plan);
    assert.equal(applyForecast(plan, 'unknown'), plan);
    assert.deepEqual(plan, copy);
    assert.equal(profiles.conservative.preReturn, .04);
    assert.equal(profiles.optimistic.postReturn, .075);
    assert.equal(profiles.conservative.inflation, .04);
    assert.equal(profiles.optimistic.cashReturn, .05);
    assert.equal(profiles.optimistic.healthInflation, .02);
    assert.equal(profiles.conservative.ssCola, .02);
  });

  test(plan.mode + ' uses the engine for ending balances, gap age and real dollars', () => {
    const forecast = applyForecast(plan, 'optimistic');
    assert.equal(inputError(forecast), null);
    const {inflation} = getDisplayInputs(forecast);
    const result = simulatePlan(forecast);
    const outcome = forecastOutcome(forecast);
    assert.equal(outcome.ending, result.summary.portfolioAtEnd);
    assert.equal(outcome.realEnding, result.summary.portfolioAtEnd / (1+inflation)**result.yearlyData.length);
    assert.equal(outcome.gap, computeShortfallInfo(result).firstShortfallAge);
    assert.equal(forecastOutcome(plan).gap, computeShortfallInfo(simulatePlan(plan)).firstShortfallAge);
  });
}

test('only household assumptions change in a couple forecast, preserving both owners and the individual plan', () => {
  const source = {...couple, couple:{...couple.couple, shared:{...couple.couple.shared,retirementShockRate:-.3}}};
  const edits = editRate(source, 'optimistic', null, 'ssCola', 0);
  const forecast = applyForecast(source, 'optimistic', edits);
  assert.equal(forecast.preReturn, source.preReturn);
  assert.equal(forecast.couple.shared.preReturn, .08);
  assert.equal(forecast.couple.shared.ssCola, 0);
  assert.equal(forecast.couple.shared.retirementShockRate, -.3);
  assert.equal(forecast.couple.primary, source.couple.primary);
  assert.equal(forecast.couple.spouse, source.couple.spouse);
  assert.equal(source.couple.shared.preReturn, .06);
  assert.equal(applyForecast(source, 'conservative', edits).couple.shared.ssCola, .02);
});

test('sparse edits follow changing underlying assumptions and allow clearing linked rates', () => {
  const source = {...single, healthInflation:.07, ssCola:.015};
  const edits = editRate(source, 'custom', null, 'preReturn', .065);
  const linked = editRate(source, 'custom', edits, 'healthInflation', null);
  const result = applyForecast({...source, inflation:.035}, 'custom', linked);
  assert.equal(result.healthInflation, null);
  assert.equal(result.ssCola, .015);
  assert.equal(result.preReturn, .065);
  assert.equal(result.inflation, .035);
  assert.deepEqual(edits, {custom:{preReturn:.065}});
  assert.equal(editRate(source, 'expected', edits, 'cashReturn', .09), edits);
  assert.equal(editRate(source, 'custom', edits, 'salaryIncome', 0), edits);
});

test('home value only adds growth to scheduled proceeds and an explicit proceeds edit replaces growth', () => {
  const source = {...single, saleYear:single.projectionStartYear + 2, netProceeds:100000};
  const rates = {custom:{homeValue:300000, homeAppreciation:.02}};
  const forecast = applyForecast(source, 'custom', rates);
  assert.equal(Math.round(forecast.netProceeds), 112120);
  assert.equal(forecast.homeValue, undefined);
  assert.equal(source.netProceeds, 100000);
  assert.equal(applyForecast(source,'optimistic').netProceeds, 100000);
  assert.equal(applyForecast({...source,saleYear:null}, 'custom', rates).netProceeds, 100000);
  const revised = editRate(source,'custom',rates,'netProceeds',105000);
  assert.equal(applyForecast(source,'custom',revised).netProceeds,105000);
  const cleared = editRate(source,'custom',revised,'netProceeds',null);
  assert.equal(applyForecast(source,'custom',cleared).netProceeds,null);
  const loss = salePreview(source,{homeValue:300000,homeAppreciation:-.4});
  assert.equal(loss.proceeds,0);
  assert.ok(loss.change < -100000);
});

test('out-of-range rates produce a warning instead of a projection', () => {
  assert.ok(forecastOutcome({...single, inflation:-1}).issue);
  assert.ok(forecastOutcome({...single, healthInflation:-.01}).issue);
  assert.ok(forecastOutcome({...single, ssCola:1.1}).issue);
  assert.equal(inputError(applyForecast({...single, inflation:-.999, preReturn:-1, cashReturn:1}, 'optimistic')),null);
});

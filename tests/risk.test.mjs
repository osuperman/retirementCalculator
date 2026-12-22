import test from 'node:test';
import assert from 'node:assert/strict';
import { computeShortfallInfo, simulatePlan, runMonteCarlo } from '../src/finance/engine.js';
import { marketGenerator, historicalStarts } from '../src/finance/risk.js';
import { zero, couple } from './fixtures.mjs';

test('a material one-year or cumulative shortfall independently fails funding', () => {
  for (const [gap,n,status] of [[500,1,'danger'],[90,12,'danger'],[90,1,'danger'],[1,1,'ok']]) {
    const result = computeShortfallInfo({
      yearlyData: Array(n).fill({total:100000, unmetCashFlow:gap}),
      summary: {year1Spending:60000, totalUnmetCashFlow:gap*n, portfolioAtRetirement:100000, portfolioAtEnd:100000},
    });
    assert.equal(result.status,status);
  }
});

test('advanced market samples include accumulation, repeat by seed and vary with horizon', () => {
  const input = {...zero,currentAge:55,planThroughAge:62,balanceRoth:100000};
  const settings = {seed:21,extraYears:3,assets:true,stockMean:.08,stockVol:.2,bondMean:.04,
    bondVol:.07,inflationVol:.02,cashVol:.01,fatTails:true};
  const risk = runMonteCarlo(input,20,settings);
  assert.deepEqual(risk,runMonteCarlo(input,20,settings));
  assert.ok(risk.percentiles[0].p10 < risk.percentiles[0].p90);
  assert.ok(risk.percentiles.at(-1).age > 62);
  assert.ok(risk.percentiles.at(-1).sampleCount < 20);
});

test('zero volatility agrees with deterministic projection in both modes', () => {
  const input = {...zero,currentAge:55,planThroughAge:66,balanceRoth:100000,preReturn:.02,postReturn:.03,
    portfolioVolatility:0,flexibleSpending:false};
  for(const scenario of [input,{mode:'couple',couple:couple(input,input,input)}]) {
    const risk = runMonteCarlo(scenario,3);
    assert.equal(risk.finalP50, simulatePlan(scenario).summary.portfolioAtEnd);
    assert.equal(risk.finalP90,risk.finalP10);
  }
});

test('historical return shock starts at retirement and then resets', () => {
  const {marketPath} = marketGenerator({...zero,postReturn:.04},{episode:2008,stockWeight:1},1)(5);
  assert.equal(marketPath[0].returnRate,0);
  assert.ok(Math.abs(marketPath[1].returnRate+.3655)<1e-9);
  assert.equal(marketPath[4].returnRate,.04);
});

test('historical windows cover complete retirement periods only', () => {
  assert.equal(historicalStarts(30).length,69);
  assert.deepEqual(historicalStarts(98),[1928]);
  assert.deepEqual(historicalStarts(99),[]);
  const {marketPath} = marketGenerator(zero,{episode:1928,stockWeight:1,fullHistory:true},0)(98);
  assert.ok(marketPath.every(row => Number.isFinite(row.stockRate)));
  assert.equal(marketPath.at(-1).stockRate,17.78/100);
});

test('invalid numerical runs never generate percentile or depletion observations', () => {
  const scenario = {...zero,balanceTradIra:1000000,healthcarePre65:30000,useAcaSubsidyEstimate:true,
    acaEligible:true,acaAnnualPremium:30000,acaBenchmarkPremium:30000};
  const risk = runMonteCarlo(scenario,3);
  assert.equal(risk.invalidRunCount,3);
  assert.equal(risk.finalP50,null);
  assert.equal(risk.avgDepletionAge,null);
  assert.deepEqual(risk.percentiles,[]);
});

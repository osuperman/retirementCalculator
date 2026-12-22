import test from 'node:test';
import assert from 'node:assert/strict';
import {marketplaceStatus} from '../src/finance/marketplaceStatus.js';

test('Marketplace status distinguishes enabling estimates from modeling a credit',()=>{
  const plan = {acaAnnualPremium:9000,acaBenchmarkPremium:8500};
  assert.match(marketplaceStatus(plan),/off/);
  plan.useAcaSubsidyEstimate=true;
  assert.match(marketplaceStatus(plan),/other-coverage/);
  plan.acaEligible=true;
  for (const key of ['acaAnnualPremium','acaBenchmarkPremium'])
    assert.match(marketplaceStatus({...plan,[key]:0}),/both annual premiums/);
  assert.match(marketplaceStatus({...plan,acaCoverageMonths:0}),/months are zero/);
  assert.match(marketplaceStatus(plan),/depending on income/);
});

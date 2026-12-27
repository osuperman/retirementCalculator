import test from 'node:test';
import assert from 'node:assert/strict';
import {marketplaceStatus} from '../src/finance/marketplaceStatus.js';

test('Marketplace status distinguishes enabling estimates from modeling a credit',()=>{
  const plan = {acaAnnualPremium:9000,acaBenchmarkPremium:8500};
  assert.match(marketplaceStatus(plan),/off/);
  plan.useAcaSubsidyEstimate=true;
  assert.match(marketplaceStatus(plan),/another coverage option/);
  plan.acaEligible=true;
  for (const key of ['acaAnnualPremium','acaBenchmarkPremium'])
    assert.match(marketplaceStatus({...plan,[key]:0}),/both yearly premiums/);
  assert.match(marketplaceStatus({...plan,acaCoverageMonths:0}),/set to zero/);
  assert.match(marketplaceStatus({...plan,acaCoverageMonths:0,acaCoverageYear:2030}),/Other years/);
  assert.match(marketplaceStatus(plan),/depending on income/);
});

import { getDisplayInputs, simulateWithReturns } from './engine.js';
import { fundingBounds } from './fundingStatus.js';
import { marketGenerator } from './risk.js';

// Draw once for the union of calendar years. Independent seeded runs would drift
// after the first draw when plans cover different numbers of years.
export function pairedMarkets(inputs, source = 0, count = 500, seed = 721, progress) {
  const plans = inputs.map(getDisplayInputs);
  const start = Math.min(...plans.map(p => p.projectionStartYear));
  const lengths = plans.map(p => p.planThroughAge - p.currentAge + 1);
  const offsets = plans.map(p => p.projectionStartYear - start);
  const years = Math.max(...lengths.map((length, i) => offsets[i] + length));
  const market = plans[source];
  const working = offsets[source] + Math.max(0, market.retirementAge - market.currentAge);
  const draw = marketGenerator(market, {seed}, working);
  const scores = plans.map(() => ({ funded:0, unresolved:0 }));
  for (let n = 1; n <= count; n++) {
    // Hold returns constant across plans before fees. Leave each household's
    // own inflation, spending, contributions, taxes and fees in place.
    const rates = draw(years).marketPath.map(({returnRate, cashRate}) => ({returnRate, cashRate}));
    inputs.forEach((plan, i) => {
      const marketPath = rates.slice(offsets[i], offsets[i] + lengths[i]);
      const result = simulateWithReturns(plan, undefined, {marketPath, useFlexibleSpending:false});
      if (result.invalid) scores[i].unresolved++;
      else if (!result.depleted) scores[i].funded++;
    });
    if (n % 25 === 0) progress?.(n);
  }
  return scores.map(({funded, unresolved}) => ({
    funded, unresolved, count, seed, ...fundingBounds(funded, unresolved, count),
  }));
}

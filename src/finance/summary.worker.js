import { runMonteCarlo, spendingSearch, getDisplayInputs } from './engine.js';

self.onmessage = ({data:{kind,inputs}}) => {
  try {
    if (kind === 'spending') {
      self.postMessage(spendingSearch(inputs));
      return;
    }
    const run = flexibleSpending => {
      const plan = inputs.mode === 'couple'
        ? {...inputs,couple:{...inputs.couple,shared:{...inputs.couple.shared,flexibleSpending}}}
        : {...inputs,flexibleSpending};
      return runMonteCarlo(plan,500,{seed:721});
    };
    const fixed = run(false);
    const flexible = run(true);
    const selected = getDisplayInputs(inputs).flexibleSpending !== false ? flexible : fixed;
    self.postMessage({...selected,fixed:fixed.bounds,flexible:flexible.bounds,
      cutCount:flexible.cutCount, avgCutYears:flexible.avgCutYears,avgCutDollars:flexible.avgCutDollars});
  } catch (error) {
    self.postMessage({error:error.message});
  }
};

import { planFixes } from './planFixes.js';
import { runMonteCarlo, spendingSearch, getDisplayInputs } from './engine.js';

self.onmessage = ({data:{kind,inputs}}) => {
  try {
    if (kind === 'spending') {
      self.postMessage(spendingSearch(inputs));
      return;
    }
    const run = (flexibleSpending, source = inputs) => {
      const plan = source.mode === 'couple'
        ? {...source,couple:{...source.couple,shared:{...source.couple.shared,flexibleSpending}}}
        : {...source,flexibleSpending};
      return runMonteCarlo(plan,500,{seed:721});
    };
    const fixed = run(false);
    const flexible = run(true);
    const flex = getDisplayInputs(inputs).flexibleSpending !== false;
    const selected = flex ? flexible : fixed;
    self.postMessage({...selected,fixed:fixed.bounds,flexible:flexible.bounds,
      cutCount:flexible.cutCount, avgCutYears:flexible.avgCutYears,avgCutDollars:flexible.avgCutDollars,
      flexibleInvalidRunCount:flexible.invalidRunCount});
    // Sent second, so the main answer does not wait for these.
    const usable = selected.invalidRunCount < selected.numSims;
    self.postMessage({fixes: usable ? [{label:'Current plan',rate:selected.successRate},
      ...planFixes(inputs).map(fix => ({label:fix.label,rate:run(flex,fix.inputs).successRate}))] : []});
  } catch (error) {
    self.postMessage({error:error.message});
  }
};

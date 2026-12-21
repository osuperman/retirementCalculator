import { getDisplayInputs, runMonteCarlo } from './engine.js';
import { historicalStarts, stressYears } from './risk.js';
import { distributionYears } from './policy.js';

self.onmessage = ({ data: { inputs, settings } }) => {
  try {
    const plan = getDisplayInputs(inputs);
    const project = (label, changes, episode, fullHistory = false) => {
      const scenario = inputs.mode === 'couple'
        ? { ...inputs, couple: {...inputs.couple, shared: {...inputs.couple.shared, ...changes}} }
        : {...inputs, ...changes};
      const result = runMonteCarlo(scenario, episode ? 1 : settings.count,
        episode ? {...settings, episode, fullHistory, extraYears: 0} : settings);
      const { successRate, legacyRate, avgFailureGap, avgFailureYears, finalP50, invalidRunCount } = result;
      return {label, successRate, legacyRate, avgFailureGap, avgFailureYears, finalP50, invalidRunCount};
    };
    const rows = [
      project('Fixed budget', { flexibleSpending: false }),
      project('Flexible budget', { flexibleSpending: true }),
      project('Essentials only', { flexibleSpending: false, baseExpenses: plan.baseExpenses*settings.essential }),
    ];
    const stress = stressYears.map(year => project(year + ' start', {flexibleSpending:false}, year));
    const duration = distributionYears(inputs, plan.projectionStartYear ?? new Date().getFullYear());
    const rolling = historicalStarts(duration).map(year =>
      project(year + '–' + (year + duration - 1), {flexibleSpending:false}, year, true));
    self.postMessage({rows, stress, rolling, duration});
  } catch (error) {
    self.postMessage({error: error.message});
  }
};

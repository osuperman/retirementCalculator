import { expectsInheritance, inheritanceScenario } from './inheritances.js';
import { scaledBudget } from './fundingStatus.js';
import { budgetForLevel } from './lifestyle.js';
import { withHorizon } from './risk.js';
import { getDisplayInputs, runMonteCarlo } from './engine.js';
import { historicalStarts, stressYears } from './risk.js';
import { distributionYears } from './policy.js';

self.onmessage = ({ data: { inputs, settings } }) => {
  try {
    const plan = getDisplayInputs(inputs);
    const project = (label, changes, episode, fullHistory = false, extend=0) => {
      const scenario = inputs.mode === 'couple'
        ? { ...inputs, couple: {...inputs.couple, shared: {...inputs.couple.shared, ...changes}} }
        : {...inputs, ...changes};
      const result = runMonteCarlo(withHorizon(scenario,extend), episode ? 1 : settings.count,
        episode ? {...settings, episode, fullHistory, extraYears: 0} : settings);
      const {successRate, bounds, legacyBounds, avgFailureGap, avgFailureYears, realMedianEnd, medianFirstGap, invalidRunCount, numSims, blockers, avgCutYears,avgCutDollars} = result;
      return {label,successRate,bounds,legacyBounds,avgFailureGap,avgFailureYears,realMedianEnd,medianFirstGap,invalidRunCount,numSims,blockers,avgCutYears,avgCutDollars};
    };
    const budget = inputs.mode === 'couple' ? inputs.couple.shared : inputs;
    const start = plan.projectionStartYear ?? new Date().getFullYear();
    const stress = (label, changes) => project(label,{...changes,flexibleSpending:false});
    const rows = [
      project(budget.lifestyleBudget?.enabled ? 'Follow the planned budget' : 'Spend the same every year', { flexibleSpending: false }),
      project('Spend less after a bad year', { flexibleSpending: true }),
      project('Essentials only', { flexibleSpending: false, ...(budget.lifestyleBudget?.enabled
        ? budgetForLevel(budget,'essential') : scaledBudget(budget, plan.baseExpenses*settings.essential)) }),
    ];
    if (settings.stresses) {
      rows.push(
        stress('Social Security cut by 22% from 2033',{ssReductionRate:.22,ssReductionYear:2033}),
        stress('Health costs rise 7% a year',{healthInflation:.07}),
        stress('Investment fees 1% higher',{investmentFee:Math.min(1,(budget.investmentFee||0)+.01)}),
        stress('Care costs $120,000 a year for the last 3 years',{careYear:Math.max(start,start+plan.planThroughAge-plan.currentAge-2),careYears:3,careCost:120000}),
        project('You live 5 years longer',{flexibleSpending:false},null,false,5)
      );
      if (expectsInheritance(budget)) rows.push(
        stress('Inheritances come 5 years late',inheritanceScenario(budget,5)),
        stress('Inheritances come 10 years late',inheritanceScenario(budget,10)),
        stress('No future inheritance',inheritanceScenario(budget))
      );
    }
    const episodes = stressYears.map(year => project('Retiring into ' + year, {flexibleSpending:false}, year));
    const duration = distributionYears(inputs, plan.projectionStartYear ?? new Date().getFullYear());
    const rolling = historicalStarts(duration).map(year =>
      project(year + '–' + (year + duration - 1), {flexibleSpending:false}, year, true));
    self.postMessage({rows, stress:episodes, rolling, duration, constantInflation:settings.constantInflation});
  } catch (error) {
    self.postMessage({error: error.message});
  }
};

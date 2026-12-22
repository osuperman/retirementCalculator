import { scaledBudget } from './fundingStatus.js';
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
      project('Fixed budget', { flexibleSpending: false }),
      project('Flexible budget', { flexibleSpending: true }),
      project('Essentials only', { flexibleSpending: false, ...scaledBudget(budget, plan.baseExpenses*settings.essential) }),
    ];
    if (settings.stresses) {
      rows.push(
        stress('Benefits down 22% from 2033',{ssReductionRate:.22,ssReductionYear:2033}),
        stress('Medical inflation 7%',{healthInflation:.07}),
        stress('Additional 1% fee',{investmentFee:Math.min(1,(budget.investmentFee||0)+.01)}),
        stress('Care · $120k/yr for last 3 planned years',{careYear:Math.max(start,start+plan.planThroughAge-plan.currentAge-2),careYears:3,careCost:120000}),
        project('Five more years',{flexibleSpending:false},null,false,5)
      );
      if (budget.inheritanceAmount>0 && budget.includeInheritance!==false) rows.push(
        stress('Inheritance five years late',{inheritanceYear:budget.inheritanceYear+5}),
        stress('No cash inheritance',{includeInheritance:false})
      );
    }
    const episodes = stressYears.map(year => project(year + ' start', {flexibleSpending:false}, year));
    const duration = distributionYears(inputs, plan.projectionStartYear ?? new Date().getFullYear());
    const rolling = historicalStarts(duration).map(year =>
      project(year + '–' + (year + duration - 1), {flexibleSpending:false}, year, true));
    self.postMessage({rows, stress:episodes, rolling, duration, constantInflation:settings.constantInflation});
  } catch (error) {
    self.postMessage({error: error.message});
  }
};

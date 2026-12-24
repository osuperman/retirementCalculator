import { marketStatus } from './marketStatus.js';
import { rateLabel } from './useSpendingSearch.js';

const messages = {
  idle: 'See how often your savings last when investment returns vary each year.',
  running: 'Testing your plan across 500 simulated markets…',
  stale: 'Your plan changed. Run the tests again to update this result.',
  error: 'The last test did not finish. Open the market test to try again.',
  blocked: 'Check the missing or invalid inputs before relying on a market test.',
  unavailable: 'No usable market result. Open the test to review the details.',
};

export function MarketOutlook(props) {
  const {age, flexible, result, onRisk, onReview} = props;
  const state = marketStatus(props);
  const review = state === 'blocked';
  return <section aria-label="Market simulations">
    <h3>Variable returns</h3>
    <p aria-live="polite">{state === 'ready' ? <>
      Savings lasted to age {age} in <strong>{rateLabel(flexible ? result.flexible : result.fixed)}</strong> of {result.numSims} simulated markets
      {flexible ? ' with spending cuts allowed.' : ' without spending cuts.'}
      {result.invalidRunCount > 0 && ' The range includes unfinished tests.'}
      {result.isEstimate && ' Some inputs are estimates.'}
    </> : messages[state]}</p>
    <button className="metric-jump print:hidden" onClick={review ? onReview : onRisk}>
      {review ? 'Review inputs' : state === 'idle' ? 'Explore 500 market tests' : 'Open market test'} <span aria-hidden="true">→</span>
    </button>
  </section>;
}

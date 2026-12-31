import { marketStatus } from './marketStatus.js';
import { rateLabel } from './useSpendingSearch.js';

const messages = {
  idle: 'See how often your plan covers expenses when investment returns vary each year.',
  running: 'Testing your plan across 500 simulated markets…',
  stale: 'Your plan changed. Run the tests again to update this result.',
  error: 'We couldn’t finish the last test. Open the market test to try again.',
  blocked: 'Check the details in your plan before you rely on a market test.',
  unavailable: 'We don’t have a result yet. Open the market test to see what needs attention.',
};

export function MarketOutlook(props) {
  const {age, flexible, result, onRisk, onReview} = props;
  const state = marketStatus(props);
  const review = state === 'blocked';
  return <section aria-label="Market simulations">
    <h3>Variable returns</h3>
    <p aria-live="polite">{state === 'ready' && props.missingBudget
      ? 'This test leaves out everyday retirement costs. Add a budget and run the test again.'
      : state === 'ready' ? <>
      Your plan covered expenses to age {age} in <strong>{rateLabel(flexible ? result.flexible : result.fixed)}</strong> of {result.numSims} simulated markets
      {flexible ? ' with spending cuts allowed.' : ' without spending cuts.'}
      {result.invalidRunCount > 0 && ' The range includes unfinished tests.'}
      {result.isEstimate && ' Some inputs are estimates.'}
    </> : messages[state]}</p>
    <div className="review-actions print:hidden">
      <button className="text-action" onClick={review ? onReview : onRisk}>
        {review ? 'Open Things to check' : 'Open Simulate different markets'}
      </button>
      {!review && props.onCompare && <button className="text-action" onClick={props.onCompare}>
        {props.compareLabel} →
      </button>}
    </div>
  </section>;
}

import { fmtMoneyFull } from '../finance/engine.js';
import { rateLabel } from './useSpendingSearch.js';
import './SpendingCutResults.css';

// Coverage uses all requested trials. The averages include only completed
// flexible trials in which the engine recorded at least one reduction.
export function SpendingCutResults({count,fixed,flexible,cuts,selected}) {
  const completed=count-cuts.invalidRunCount;
  const policies=[['Without cuts',fixed],['With cuts allowed',flexible]];
  return <div className="spending-cut-results">
    <p>All bills paid, same {count} simulated markets</p>
    <dl>{policies.map(([label,bounds],index)=>
      <div key={label}>
        <dt>{label}{selected===Boolean(index) && <span className="sr-only">, Current rule</span>}</dt>
        <dd><strong>{rateLabel(bounds)}</strong> {bounds.lower===bounds.upper
          ? <span>{Math.round(bounds.lower*count)} of {count}</span>
          : <span>{Math.round((bounds.upper-bounds.lower)*count)} unfinished</span>}</dd>
        <dd className="tests-road" aria-hidden="true"><i style={{width:bounds.lower*100+'%'}}/><i style={{width:(bounds.upper-bounds.lower)*100+'%'}}/>{bounds.upper<1 && <i/>}</dd>
      </div>)}
    </dl>
    {selected===false && <p>Your plan keeps its budget. Only the alternative allows cuts.</p>}
    {!completed ? <p>No tests with cuts allowed finished. We can’t estimate spending reductions.</p>
      : !cuts.cutCount ? <p>No spending cuts in the {completed} completed tests with cuts allowed.</p>
      : <>
        <p>With cuts allowed, <strong>{cuts.cutCount} of {completed}</strong> completed tests reduced spending. A test can cut spending and still leave bills unpaid.</p>
        <p>Across those {cuts.cutCount} tests, cuts averaged <strong>{cuts.avgCutYears.toFixed(1)} years</strong> and <strong>{fmtMoneyFull(cuts.avgCutDollars)}</strong> less spending in total per test, in future dollars.</p>
      </>}
  </div>;
}

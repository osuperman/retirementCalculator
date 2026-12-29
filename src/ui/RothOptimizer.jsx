import {fmtMoneyFull as money} from '../finance/engine.js';
import {yearLabel} from './yearLabels.js';
import {confirmAction} from './confirmAction.js';
import {moneyRole} from './moneyRoles.js';

// The age bands remain editable in Settings. All new comparisons use the
// full Roth page, so the same tax totals and review checks apply everywhere.
export default function RothOptimizer({inputs,owner='individual',start=inputs.projectionStartYear,apply,onRoth,children}) {
  const active = inputs.rothSchedule?.amounts;
  const manual = inputs.conversionBridge || inputs.conversionMid || inputs.conversionFinal;
  const person = owner==='individual' ? '' : inputs.name || (owner==='primary'?'Primary':'Spouse');
  const targets=Object.entries(active ?? {}).filter(([,amount])=>amount>0);
  const status=active ? targets.length ? 'Yearly schedule' : 'No conversions planned'
    : manual ? 'Amounts by age' : 'No conversions planned';
  return <div className="col-span-full min-w-0 space-y-3">
    <strong>{person || 'Current plan'} · {status}</strong>
    <p className="help-note">Compare projected taxes, healthcare costs and the accounts you’d draw from before you edit your plan.</p>
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" className="primary-action" onClick={()=>onRoth('compare')}>Compare Roth options</button>
      <button type="button" className="metric-jump" onClick={()=>onRoth('edit',owner)}>
        {person ? 'Edit yearly amounts for '+person : 'Edit yearly amounts'}
      </button>
    </div>
    {active && <div className="help-note">
      {!!targets.length && <details><summary>Scheduled transfers in today’s dollars</summary>
        {targets.map(([age,amount])=><p key={age}>{yearLabel(start+Number(age)-inputs.currentAge,{...inputs,projectionStartYear:start})}
          {' '}· <span data-money={moneyRole(amount,'transfer')}>{money(amount)}</span></p>)}
        <p>Other years have no scheduled conversions.</p>
      </details>}
      <button type="button" className="metric-jump" onClick={async()=>{
        if(await confirmAction('Remove the yearly Roth schedule'+(person?' for '+person:'')+'? Your plan will use the amounts by age below. Other plan settings will stay the same.','Use amounts by age')) apply(null);
      }}>Clear schedule and use amounts by age</button>
    </div>}
    <details>
      <summary>{active ? 'View inactive amounts by age' : 'Edit amounts by age'}</summary>
      <p className="help-note">These amounts apply each year from retirement until Social Security starts, in today’s dollars.
        {active ? ' Your yearly schedule takes priority.' : ' Editing these fields updates your current plan.'}</p>
      <fieldset disabled={!!active} className="grid gap-4 sm:grid-cols-3">{children}</fieldset>
    </details>
  </div>;
}

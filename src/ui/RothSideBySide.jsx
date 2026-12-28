import { fmtMoneyFull } from '../finance/engine.js';
import { fieldMoneyRole } from './moneyRoles.js';
import './RothSideBySide.css';

const money=value=>Number.isFinite(value)?fmtMoneyFull(value):'—';
const fields=[
  ['conversion','converted','Moved to Roth'],
  ['tax','taxes','Income tax and penalties'],
  ['medical','health','Healthcare'],
  ['wealth','wealth','Estimated after-tax portfolio value at the end'],
];

// Both tools return totals on their own time and dollar basis. Compare only
// amounts from the same run and leave rounding to the existing money formatter.
export function RothSideBySide({current,choice,real,optimizer=false}) {
  const metrics=optimizer ? fields : [...fields,['rmd',null,'Required withdrawals'],['unpaid',null,'Amount still needed for expenses']];
  return <div className="roth-side" role="status">
    <div className="roth-caption">Preview · {real?'Today’s':'Future'} dollars · Full plan</div>
    <div className="roth-head"><span>Estimate</span><b>Current plan</b><b>{choice.name}</b><b>Change</b></div>
    {metrics.map(([key,alt,title])=>{
      const field=optimizer?alt:key;
      const before=current[field],after=choice[field];
      const delta=after-before;
      if (key==='unpaid' && !before && !after) return null;
      return <div key={key} className="roth-pair">
        <span>{title}</span>
        <b><small>Current plan</small><span data-money={fieldMoneyRole(key,before)}>{money(before)}</span></b>
        <b><small>{choice.name}</small><span data-money={fieldMoneyRole(key,after)}>{money(after)}</span></b>
        <b><small>Change</small>{Math.round(delta)>0?'+':''}{money(delta)}</b>
      </div>;
    })}
  </div>;
}

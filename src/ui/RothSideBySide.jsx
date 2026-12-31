import { fmtMoneyFull } from '../finance/engine.js';
import { fieldMoneyRole } from './moneyRoles.js';
import './RothSideBySide.css';

const money=value=>Number.isFinite(value)?fmtMoneyFull(value):'—';
const fields=[
  ['conversion','Moved to Roth IRA'],
  ['tax','Income tax and penalties'],
  ['medical','Healthcare costs'],
  ['wealth','Estimated after-tax portfolio value at the end'],
  ['rmd','Required withdrawals'],
  ['unpaid','Amount still needed for expenses'],
];

export function RothSideBySide({current,choice,real}) {
  return <div className="roth-side" role="status">
    <div className="roth-caption">Preview of the full plan in {real?'today’s':'future'} dollars</div>
    <div className="roth-head"><span>Estimate</span><b>Current plan</b><b>{choice.label}</b><b>Compared with your current plan</b></div>
    {fields.map(([key,title])=>{
      const before=current[key],after=choice[key];
      const delta=after-before;
      if (key==='unpaid' && !before && !after) return null;
      return <div key={key} className="roth-pair">
        <span>{title}</span>
        <b><small>Current plan</small><span data-money={fieldMoneyRole(key,before)}>{money(before)}</span></b>
        <b><small>{choice.label}</small><span data-money={fieldMoneyRole(key,after)}>{money(after)}</span></b>
        <b><small>Compared with your current plan</small>
          {Math.round(Math.abs(delta)) ? (delta>0?'Increase of ':'Decrease of ')+money(Math.abs(delta)) : 'Same amount'}
        </b>
      </div>;
    })}
  </div>;
}

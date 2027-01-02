import { plainDetail } from './yearLabels.js';
import './FinancialHighlights.css';
import { MilestoneIcon } from './MilestoneIcon.jsx';
import { Fold } from './SectionRow.jsx';
import { fmtMoneyFull } from '../finance/engine.js';
import { moneyRole } from './moneyRoles.js';

export function InheritanceNotice({deposit,onSelect}) {
  if (!deposit) return null;
  if (Array.isArray(deposit)) {
    const notices=deposit.map(d=><InheritanceNotice key={JSON.stringify([d.plan,d.year])} deposit={d} onSelect={onSelect}/>);
    const years=new Set(deposit.map(d=>d.year)).size;
    return years>3 && onSelect ? <Fold className="inheritance-years" title="Inheritance activity" value={years+' years'}>{notices}</Fold> : notices;
  }
  const text=<><strong><MilestoneIcon type="inheritance"/>{deposit.plan && deposit.plan+': '}Inheritance, {deposit.date}</strong><span>{plainDetail(deposit.detail)}</span></>;
  return onSelect ? <button className="inheritance-notice" onClick={()=>onSelect(deposit.year)}>{text}</button>
    : <div className="inheritance-notice">{text}</div>;
}

export function InheritanceAmount({deposit}) {
  if (!deposit) return null;
  return <span className="cash-deposit">{deposit.plan && deposit.plan+': '}
    {deposit.amount>0 ? <>Inheritance deposits <span data-money={moneyRole(deposit.amount,'in')}>{fmtMoneyFull(deposit.amount)}</span></> : 'Inheritance activity'}</span>;
}

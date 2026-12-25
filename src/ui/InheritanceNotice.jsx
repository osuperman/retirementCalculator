import './FinancialHighlights.css';
import { fmtMoneyFull } from '../finance/engine.js';

export function InheritanceNotice({deposit,onSelect}) {
  if (!deposit) return null;
  if (Array.isArray(deposit)) {
    const notices=deposit.map(d=><InheritanceNotice key={JSON.stringify([d.plan,d.year])} deposit={d} onSelect={onSelect}/>);
    const years=new Set(deposit.map(d=>d.year)).size;
    return years>3 && onSelect ? <details><summary>Inheritance activity in {years} years</summary>{notices}</details> : notices;
  }
  const text=<><strong><svg aria-hidden="true" width="22" height="22" viewBox="-11 -11 22 22" style={{display:'inline',verticalAlign:'middle',marginRight:6}}><InheritanceSymbol/></svg>{deposit.plan && deposit.plan+' · '}Inheritance · {deposit.date}</strong><span>{deposit.detail}</span></>;
  return onSelect ? <button className="inheritance-notice" onClick={()=>onSelect(deposit.year)}>{text}</button>
    : <div className="inheritance-notice">{text}</div>;
}

export function InheritanceAmount({deposit}) {
  if (!deposit) return null;
  return <span className="cash-deposit">{deposit.plan && deposit.plan+' · '}
    {deposit.amount>0 ? 'Inheritance deposits · '+fmtMoneyFull(deposit.amount) : 'Inheritance activity'}</span>;
}
export function InheritanceSymbol() {
  return <>
    <path d="M0 -11L11 0 0 11 -11 0Z" fill="var(--positive-ink)" stroke="var(--surface)" strokeWidth="1.5"/>
    <path d="M-4 0H4M0 -4V4" stroke="var(--surface)" strokeWidth="2"/>
  </>;
}

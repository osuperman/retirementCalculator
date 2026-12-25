import { saleColor, saleDetail } from './homeSale.js';
import { fmtMoneyFull } from '../finance/engine.js';
import './HomeSale.css';

export function HouseSymbol() {
  return <>
    <circle r="10" stroke="var(--surface)" strokeWidth="2" fill={saleColor}/>
    <path d="M-6 0L0 -5 6 0 M-4 -1V5H4V-1" fill="none" stroke="var(--surface)" strokeWidth="1.6" strokeLinejoin="round"/>
  </>;
}

export function SaleNotice({sale,onSelect}) {
  if (!sale) return null;
  const text=<><strong><svg aria-hidden="true" width="22" height="22" viewBox="-11 -11 22 22"
    style={{display:'inline',verticalAlign:'middle',marginRight:6}}><HouseSymbol/></svg>{sale.plan ? sale.plan+' · ' : ''}Home sale · {sale.date}</strong>
    <span>{saleDetail(sale)}</span></>;
  return onSelect ? <button type="button" className="sale-notice" onClick={()=>onSelect(sale.year)}>{text}</button>
    : <div className="sale-notice">{text}</div>;
}

export function SaleAmount({sale}) {
  return <span className="sale-amount">{sale.plan ? sale.plan+' · ' : ''}Home sale · {fmtMoneyFull(sale.amount)} added to cash</span>;
}

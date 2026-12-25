import { saleDetail } from './homeSale.js';
import { fmtMoneyFull } from '../finance/engine.js';
import './HomeSale.css';

export function SaleNotice({sale,onSelect}) {
  if (!sale) return null;
  const text=<><strong>{sale.plan ? sale.plan+' · ' : ''}Home sale · {sale.date}</strong>
    <span>{saleDetail(sale)}</span></>;
  return onSelect ? <button type="button" className="sale-notice" onClick={()=>onSelect(sale.year)}>{text}</button>
    : <div className="sale-notice">{text}</div>;
}

export function SaleAmount({sale}) {
  return <span className="sale-amount">{sale.plan ? sale.plan+' · ' : ''}Home sale · {fmtMoneyFull(sale.amount)} added to cash</span>;
}

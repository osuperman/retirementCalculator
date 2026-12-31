import {  } from './yearLabels.js';
import { saleDetail } from './homeSale.js';
import { MilestoneIcon } from './MilestoneIcon.jsx';
import { fmtMoneyFull } from '../finance/engine.js';
import { moneyRole } from './moneyRoles.js';
import './HomeSale.css';

export function SaleNotice({sale,onSelect}) {
  if (!sale) return null;
  const text=<><strong><MilestoneIcon type="sale"/>{sale.plan ? sale.plan+': ' : ''}Home sale, {sale.date}</strong>
    <span>{saleDetail(sale)}</span></>;
  return onSelect ? <button type="button" className="sale-notice" onClick={()=>onSelect(sale.year)}>{text}</button>
    : <div className="sale-notice">{text}</div>;
}

export function SaleAmount({sale}) {
  return <span className="sale-amount">{sale.plan ? sale.plan+': ' : ''}Home sale <span data-money={moneyRole(sale.amount,'in')}>{fmtMoneyFull(sale.amount)}</span> added to cash</span>;
}

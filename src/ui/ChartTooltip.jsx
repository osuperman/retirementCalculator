import './ChartTooltip.css';
import { saleColor, saleDash, saleColumn } from './homeSale.js';
import { fmtMoneyFull } from '../finance/engine.js';
import { InheritanceAmount } from './InheritanceNotice.jsx';

// Use the plotted stroke and dash pattern, or the category fill for bars and
// stacked areas. Never tint the text itself, even for very light series.
export function SeriesMark({color, line=false, pale=false, dash}) {
  return <svg className="series-mark" width="24" height="14" aria-hidden="true">
    {line ? <line x1="0" x2="24" y1="7" y2="7" stroke={color} strokeWidth="3" strokeDasharray={dash}/>
      : pale ? <><rect x="5" y="1" width="12" height="12" fill={color} fillOpacity={.2}/><rect x="5" y="1" width="12" height="3" fill={color}/></>
      : <rect x="5" y="1" width="12" height="12" rx="2" fill={color}/>}
  </svg>;
}

export function ChartTooltip({active,payload,label,labelFormatter,formatter,series,lines=false,sales=[],deposits=[]}) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip">
    <b>{labelFormatter ? labelFormatter(label,payload) : label}</b>
    {deposits.filter(d=>d.year===Number(payload[0].payload?.year ?? label)).map(d=>
      <InheritanceAmount key={d.plan || 'inheritance'} deposit={d}/>)}
    {sales.filter(s=>s && s.year===Number(payload[0].payload?.year ?? label)).map(s=>
      <div className="chart-tooltip-row" key={s.plan || 'sale'}>
        <SeriesMark color={saleColor} line dash={saleDash}/>
        <span>{s.plan ? s.plan+': ' : ''}{saleColumn}</span><strong>{fmtMoneyFull(s.amount)}</strong>
      </div>)}
    {payload.filter(item=>item.type!=='none').map((item,index)=>{
      const definition=series?.find(s=>s.field===item.dataKey);
      const line=definition ? definition.type==='line' : lines || !!item.strokeDasharray ||
        (!!item.stroke && item.stroke!=='none' && (!item.fill || item.fill==='none'));
      const color=definition?.color || (line ? item.stroke : item.fill) || item.color;
      const result=formatter ? formatter(item.value,item.name,item,index,payload) : item.value;
      const [amount,name]=Array.isArray(result)?result:[result,item.name];
      return <div className="chart-tooltip-row" key={item.dataKey}>
        <SeriesMark color={color} line={line} pale={definition?.type==='bar'} dash={item.strokeDasharray}/>
        <span>{name}</span><strong>{amount}</strong>
      </div>;
    })}
  </div>;
}

import { ReferenceLine } from 'recharts';
import { saleColor, saleDash } from './homeSale.js';

function houseLabel({viewBox},above=false) {
  return <g aria-hidden="true" transform={`translate(${viewBox.x},${viewBox.y+(above?-13:12)})`} pointerEvents="none">
    <circle r="10" stroke="var(--surface)" strokeWidth="2" fill={saleColor}/>
    <path d="M-6 0L0 -5 6 0 M-4 -1V5H4V-1" fill="none" stroke="var(--surface)" strokeWidth="1.6" strokeLinejoin="round"/>
  </g>;
}

// Recharts inspects direct chart children, so return a ReferenceLine element.
export function saleMarker(sale,x=sale?.year,above=false) {
  return sale && <ReferenceLine key={'sale-'+x} x={x} stroke={saleColor} strokeWidth={2}
    strokeDasharray={saleDash} label={props=>houseLabel(props,above)} isFront pointerEvents="none"/>;
}

export function saleMarkers(sales) {
  return [...new Set(sales.map(s=>s.year))].map(year=>saleMarker({year}));
}

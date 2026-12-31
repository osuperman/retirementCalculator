import { ReferenceLine } from 'recharts';
import { saleColor, saleDash } from './homeSale.js';
import { MilestoneIcon } from './MilestoneIcon.jsx';

function houseLabel({viewBox},above=false) {
  return <g className="home-sale-marker" aria-hidden="true" transform={`translate(${viewBox.x},${viewBox.y+(above?-13:12)})`} pointerEvents="none">
    <MilestoneIcon type="sale" plot/>
  </g>;
}

// Every chart marks the selected year this way. Recharts inspects direct chart
// children, so these helpers return a ReferenceLine element.
export const selectedYearLine = (x,props) => <ReferenceLine key="selected-year" className="selected-year-line" x={x}
  stroke="var(--marker)" strokeWidth={2.5} isFront {...props}/>;

export function saleMarker(sale,x=sale?.year,above=false) {
  return sale && <ReferenceLine key={'sale-'+x} x={x} ifOverflow={above?'visible':'discard'} stroke={saleColor} strokeWidth={2}
    strokeDasharray={saleDash} label={props=>houseLabel(props,above)} isFront pointerEvents="none"/>;
}

export function saleMarkers(sales) {
  return [...new Set(sales.map(s=>s.year))].map(year=>saleMarker({year}));
}

// Recharts needs direct ReferenceLine children. Keep one symbol per visible year
// in a separate strip above the plot, clear of home sales and selection labels.
export function inheritanceMarkers(deposits, xFor=year=>year, yearWidth=0) {
  const years=[...new Set(deposits.map(d=>d.year))].sort((a,b)=>a-b);
  const dense=years.some((year,i)=>i && (year-years[i-1])*yearWidth<23);
  const scale=dense ? (yearWidth ? Math.min(.7,Math.max(.3,yearWidth/11)) : .7) : 1;
  const lines=years.map((year,i)=><ReferenceLine key={'inheritance-'+year} x={xFor(year)}
    stroke="var(--positive-ink)" strokeWidth={2} strokeDasharray="2 4" ifOverflow="visible" isFront pointerEvents="none"
    label={({viewBox})=><g className="pv-inheritance-marker" data-year={year} aria-hidden="true"
      transform={`translate(${viewBox.x},${dense ? 9+16*(i%2) : 13}) scale(${scale})`}>
      <MilestoneIcon type="inheritance" plot/>
    </g>}/>);
  return {lines,space:years.length ? (dense?35:26) : 0};
}

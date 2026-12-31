import { Bar, CartesianGrid, ComposedChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { AgeRoad } from './AgeRoad.jsx';
import { ROAD_EDGE, roadLeft } from './ageRoad.js';
import { YearPlot } from './YearPlot.jsx';
import { dollarAxis } from './dollarAxis.jsx';
import { YearAgeAxisTick, YearControls, YearMarker } from './ProjectionExplorer.jsx';
import { chartYears } from './projectionView.js';

// A browser can capture the print layout before ResizeObserver runs. Give a
// newly mounted chart a first frame that fits the summary's letter-size page.
const printSize = {width:680,height:260};

/* One chart on the road's age scale, with the chosen year marked through it.
   Recharts reads its own parts from the children. */
export function YearChart({rows,raw,data=rows,year,onSelect,label,className,axis,tick,top=22,lines=[],stack=[],parts=5,stackOffset,tooltip,printing,children}) {
  const pick=point=>{if(point?.activeLabel!=null) onSelect(+point.activeLabel);};
  return <YearPlot className={className} rows={rows} year={year} onSelect={onSelect} label={label}>
    <ResponsiveContainer key={printing?'print':'screen'} initialDimension={printing ? printSize : undefined}
      width="100%" height="100%" minWidth={0}>
      <ComposedChart data={data} stackOffset={stackOffset} margin={{top,right:ROAD_EDGE,bottom:0,left:roadLeft(raw)}} barCategoryGap={1}
        onClick={pick} onMouseDown={(_,event)=>event.preventDefault()}>
        <CartesianGrid vertical={false} syncWithTicks stroke="var(--line)"/>
        <XAxis dataKey="year" hide={!axis} axisLine={false} tickLine={false} ticks={chartYears(rows)}
          tick={tick || <YearAgeAxisTick rows={rows}/>} height={44} interval="preserveStartEnd" minTickGap={22}/>
        <Tooltip isAnimationActive={false} content={tooltip} cursor={{fill:'var(--marker)',fillOpacity:.08}}/>
        {/* An unseen bar gives every chart the same yearly spacing. */}
        <Bar dataKey="year" hide/>
        {children}
        {/* Empty accounts would otherwise color the base line. */}
        <ReferenceLine y={0} stroke="var(--line-strong)" strokeWidth={2} isFront/>
        {dollarAxis(data,lines,stack,parts)}
      </ComposedChart>
    </ResponsiveContainer>
    <YearMarker rows={raw} index={rows.findIndex(row=>row.year===year)}/>
  </YearPlot>;
}

/* The year picker and that year's amounts on the left, one chart on the right.
   Years line up with the road, so this chart can sit under Summary's as well. */
export function AccountChart({picker,formatYear,list,road,empty,...chart}) {
  const {rows,raw,year,onSelect,printing}=chart;
  const index=rows.findIndex(row=>row.year===year);
  return <div className="pv-trip account-trip">
    <YearControls rows={rows} index={index} onSelect={onSelect} heading="" label={picker} formatYear={formatYear}/>
    {road && <AgeRoad rows={raw} year={year} onSelect={onSelect} printWidth={printing ? printSize.width : 0} {...road}/>}
    {list}
    {empty || <YearChart className="pv-curve account-graph" axis={!road} {...chart}/>}
  </div>;
}

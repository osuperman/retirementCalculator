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

/* The year picker and that year's amounts on the left, one chart on the right.
   Years line up with the road, so this chart can sit under Summary's as well.
   Recharts reads its own parts from the children. */
export function AccountChart({rows,raw,data=rows,year,onSelect,label,picker,list,road,lines,stack,tooltip,printing,children}) {
  const index=rows.findIndex(row=>row.year===year);
  const pick=point=>{if(point?.activeLabel!=null) onSelect(+point.activeLabel);};
  return <div className="pv-trip account-trip">
    <YearControls rows={rows} index={index} onSelect={onSelect} heading="" label={picker}/>
    {road && <AgeRoad rows={raw} year={year} onSelect={onSelect} printWidth={printing ? printSize.width : 0} {...road}/>}
    {list}
    <YearPlot className="pv-curve account-graph" rows={rows} year={year} onSelect={onSelect} label={label}>
      <ResponsiveContainer key={printing?'print':'screen'} initialDimension={printing ? printSize : undefined}
        width="100%" height="100%" minWidth={0}>
        <ComposedChart data={data} margin={{top:22,right:ROAD_EDGE,bottom:0,left:roadLeft(raw)}} barCategoryGap={1}
          onClick={pick} onMouseDown={(_,event)=>event.preventDefault()}>
          <CartesianGrid vertical={false} syncWithTicks stroke="var(--line)"/>
          <XAxis dataKey="year" hide={!!road} axisLine={false} tickLine={false} ticks={chartYears(rows)}
            tick={<YearAgeAxisTick rows={rows}/>} height={44} interval="preserveStartEnd" minTickGap={22}/>
          <Tooltip isAnimationActive={false} content={tooltip} cursor={{fill:'var(--marker)',fillOpacity:.08}}/>
          {/* An unseen bar gives every chart the same yearly spacing. */}
          <Bar dataKey="year" hide/>
          {children}
          {/* Empty accounts would otherwise color the base line. */}
          <ReferenceLine y={0} stroke="var(--line-strong)" strokeWidth={2} isFront/>
          {dollarAxis(data,lines,stack,5)}
        </ComposedChart>
      </ResponsiveContainer>
      <YearMarker rows={raw} index={index}/>
    </YearPlot>
  </div>;
}

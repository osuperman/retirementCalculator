import { useState } from 'react';
import { ComposedChart, ReferenceLine, ResponsiveContainer } from 'recharts';
import { MilestoneIcon } from './MilestoneIcon.jsx';
import { milestoneColor } from './milestoneSymbols.js';
import { saleDash } from './homeSale.js';
import { YearPlot } from './YearPlot.jsx';

const spacing = 24;
// A browser can capture the print layout before ResizeObserver runs. Give a
// newly mounted chart a first frame that fits the summary's letter-size page.
const printSize = {width:680,height:260};
const dashes = {sale:saleDash, inheritance:'2 4', social:'2 3', shortfall:undefined};

// Lay out full-size symbols in the strip above the data. Category bars have a
// half-step inset at both edges. Recharts supplies the final x coordinate.
function placeEvents(rows, events, width, bar) {
  const step = Math.max(0,width-72-24) / Math.max(1,rows.length-(bar ? 0 : 1));
  const lanes = [];
  const groups = [];
  for (const [index,{year}] of rows.entries()) {
    const items = events.filter(e=>e.year===year);
    if (!items.length) continue;
    // Place the inheritance diamond above a sale when both happen together.
    items.sort((a,b)=>Number(b.type==='inheritance')-Number(a.type==='inheritance'));
    const icons = items.map(event=>{
      let lane = lanes.findIndex(last=>step*(index-last)>=spacing);
      if (lane<0) lane=lanes.length;
      lanes[lane]=index;
      return {...event, y:14+lane*spacing};
    });
    groups.push({year,icons});
  }
  return {groups,top:lanes.length ? lanes.length*spacing+6 : 12};
}

function Markers({x,top,year,icons}) {
  const color=milestoneColor(icons[0].type);
  return <g transform={`translate(${x},0)`} aria-hidden="true" pointerEvents="none">
    <line y1={icons[0].y} y2={top} stroke={color} strokeWidth="1.5"/>
    {icons.map(({type,y},i)=><g key={i} transform={`translate(0,${y})`} data-year={year}
      className={'chart-milestone'+(type==='sale'?' home-sale-marker':type==='inheritance'?' pv-inheritance-marker':'')}>
      <MilestoneIcon type={type} plot/>
    </g>)}
  </g>;
}

export function MilestoneChart({data,events,bar=false,printing=false,onClick,onMouseDown,children,...plot}) {
  const [width,setWidth]=useState(600);
  const {groups,top}=placeEvents(data,events,printing ? printSize.width : width,bar);
  return <YearPlot {...plot} style={{'--milestone-space':Math.max(0,top-30)+'px'}}>
    <ResponsiveContainer key={printing?'print':'screen'} initialDimension={printing ? printSize : undefined}
      width="100%" height="100%" minWidth={0} onResize={setWidth}>
      <ComposedChart data={data} margin={{top,left:0,right:24,bottom:4}} onClick={onClick} onMouseDown={onMouseDown}>
        {groups.map(({year,icons})=>{
          const {type}=icons[0];
          return <ReferenceLine key={year} x={year} ifOverflow="visible" stroke={milestoneColor(type)}
            strokeWidth={type==='inheritance'||type==='sale'?2:1.5} strokeDasharray={Object.hasOwn(dashes,type)?dashes[type]:'4 5'}
            isFront pointerEvents="none" label={({viewBox})=><Markers x={viewBox.x} top={viewBox.y} year={year} icons={icons}/>}/>;
        })}
        {children}
      </ComposedChart>
    </ResponsiveContainer>
  </YearPlot>;
}

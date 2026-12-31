import { YAxis } from 'recharts';
import { chartDollars, dollarTicks } from './projectionView.js';

// Dollar amounts sit on their grid lines, so the plot keeps the road's full
// width. Add the axis after the marks, so fills and bars can't cover it.
export function dollarAxis(items,lines,stack,parts) {
  const ticks=dollarTicks(items,lines,stack,parts);
  const format=chartDollars(items,lines,stack);
  return <YAxis mirror width={60} axisLine={false} tickLine={false} interval={0} ticks={ticks}
    domain={[min=>Math.min(ticks[0],min),max=>Math.max(ticks.at(-1),max)]}
    tick={({y,payload})=>payload.value || ticks[0]<0 ? <text className="pv-dollars" x={0} y={y-5}>{format(payload.value)}</text> : null}/>;
}

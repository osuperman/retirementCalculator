import { yearLabel } from './yearLabels.js';

// Keep the keyboard cursor on the same projection row as the detail panels.
// Recharts' own cursor moves a transient tooltip independently of this selection.
export function YearPlot({rows, year, onSelect, label, className, style, children}) {
  const index=rows.findIndex(row=>row.year===year);
  function move(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const positions={ArrowLeft:index-1,ArrowDown:index-1,ArrowRight:index+1,ArrowUp:index+1,
      Home:0,End:rows.length-1,PageUp:index+10,PageDown:index-10};
    if (!Object.hasOwn(positions,event.key)) return;
    event.preventDefault();
    const row=rows[Math.max(0,Math.min(rows.length-1,positions[event.key]))];
    if (row) onSelect(row.year);
  }
  return <div className={'year-plot '+className} style={style} tabIndex={0} role="slider" aria-label={label}
    aria-valuemin={rows[0]?.year} aria-valuemax={rows.at(-1)?.year}
    aria-valuenow={year} aria-valuetext={yearLabel(year,rows)} onKeyDown={move}>
    {children}
  </div>;
}

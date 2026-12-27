import { SaleAmount } from './HomeSale.jsx';
import { InheritanceAmount } from './InheritanceNotice.jsx';
import { yearLabel } from './yearLabels.js';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './YearComposition.css';
import { ACCOUNT_SERIES, accountLabel } from './accountPalette.js';

const accounts = ACCOUNT_SERIES.map(({key, label, color}) => [key, label, color]);
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const labelFor = (key, label, couple) => accountLabel(key, couple) || label;

export function CompositionLegend({ rows, couple }) {
  return <div className="composition-legend"><strong>Composition</strong>{accounts.filter(([key]) => rows.some(row => row[key] > 0)).map(([key, label, color]) => <span key={key}><i style={{ background: color }} />{labelFor(key, label, couple)}</span>)}</div>;
}

export function YearComposition({ row, maximum, real, couple }) {
  const [position, setPosition] = useState(null);
  const trigger = useRef(null);
  const tooltip = useRef(null);
  const id = useId();
  const segments = accounts.filter(([key]) => row[key] > 0);
  const assets = segments.reduce((sum,[key])=>sum+row[key],0);
  const open = () => {
    const rect = trigger.current.getBoundingClientRect();
    const width = Math.min(360, window.innerWidth - 24);
    setPosition({ left: Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12)), width });
  };
  useLayoutEffect(() => {
    if (!position) return;
    const rect = trigger.current.getBoundingClientRect();
    const height = tooltip.current.offsetHeight;
    const limit = window.innerHeight - height - 12;
    const above = rect.top - height;
    tooltip.current.style.top = Math.max(12, Math.min(limit, rect.bottom > limit ? above : rect.bottom)) + 'px';
  }, [position]);
  useEffect(() => {
    if (!position) return;
    const dismiss = () => setPosition(null);
    const escape = event => { if (event.key === 'Escape') dismiss(); };
    const outside = event => { if (!trigger.current?.contains(event.target) && !tooltip.current?.contains(event.target)) dismiss(); };
    // Tabbing can scroll the newly focused bar into view. Keep the tooltip
    // attached through that scroll and dismiss it once the bar leaves the screen.
    const scroll = event => {
      if (event.target === tooltip.current) return;
      if (document.activeElement === trigger.current) {
        const rect=trigger.current.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) return open();
      }
      dismiss();
    };
    window.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', dismiss);
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('scroll', scroll, true);
      window.removeEventListener('resize', dismiss);
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', outside);
    };
  }, [position]);
  return <>
    <button ref={trigger} type="button" className="year-composition" aria-label={`End-of-year account composition for ${yearLabel(row.year,row)}, ${money.format(row.total || 0)}`} aria-describedby={position ? id : undefined}
      onMouseEnter={open} onMouseLeave={event => { if (!(event.relatedTarget instanceof Node) || !tooltip.current?.contains(event.relatedTarget)) setPosition(null); }} onFocus={open} onBlur={() => setPosition(null)} onClick={open}>
      <span className="year-composition-track">{segments.map(([key, , color]) => <span key={key} style={{ width: `${row[key] / Math.max(maximum, assets, 1) * 100}%`, background: color }} />)}</span>
    </button>
    {position && createPortal(<div ref={tooltip} id={id} role="tooltip" className="composition-tooltip" style={position} onMouseLeave={() => setPosition(null)}>
      <div className="composition-tooltip-heading"><strong>{yearLabel(row.year,row)}</strong><span>{real ? "Today's dollars" : 'Future dollars'}</span></div>
      {row.homeSale && <SaleAmount sale={row.homeSale}/>}
      <InheritanceAmount deposit={row.inheritanceDeposit}/>
      <p>Year-end balances and share of total assets</p>
      {segments.length ? segments.map(([key, label, color]) => <div className="composition-tooltip-account" key={key}><span><i style={{ background: color }} />{labelFor(key, label, couple)}</span><strong>{money.format(row[key])}</strong><small>{(row[key] / assets * 100).toFixed(1)}%</small></div>) : <p>These accounts have no money left at year end.</p>}
      {row.debtBalance>0 && <div className="composition-tooltip-account"><span>Credit card debt</span><strong>{money.format(-row.debtBalance)}</strong></div>}
      <div className="composition-tooltip-total"><span>Year-end portfolio value</span><strong>{money.format(row.total || 0)}</strong></div>
    </div>, document.body)}
  </>;
}

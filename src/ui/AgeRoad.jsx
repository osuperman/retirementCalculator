import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { placePlates, plateText, roadLeft, roadStretches, roadTicks, tickPlace, yearCenter } from './ageRoad.js';
import { yearLabel } from './yearLabels.js';
import './AgeRoad.css';

// Text widths decide where a name fits, so measure the loaded font at the current text size.
function measurer({size, family}) {
  const pen = document.createElement('canvas').getContext('2d');
  return (text, weight = 400, larger = 0) => {
    pen.font = `${weight} ${size + larger}px ${family}`;
    return pen.measureText(text).width;
  };
}

function useBox(fixed) {
  const ref = useRef(null);
  const [box, setBox] = useState({width:fixed, size:14, family:'sans-serif'});
  useLayoutEffect(() => {
    const read = () => {
      if (!ref.current) return;
      const {fontSize, fontFamily} = getComputedStyle(ref.current);
      const next = {width:fixed || ref.current.clientWidth, size:parseFloat(fontSize), family:fontFamily};
      setBox(old => old.width === next.width && old.size === next.size && old.family === next.family ? old : next);
    };
    const observer = new ResizeObserver(read);
    observer.observe(ref.current);
    read();
    document.fonts?.ready.then(() => setBox(old => ({...old})));
    return () => observer.disconnect();
  }, [fixed]);
  return [ref, box];
}

// Without onSelect the road is a picture: the ages keep their names but nothing is clickable or marked.
// The page still has its screen width when a browser starts to print, so a printed road is told its width.
// Names that don't fit are listed after the road, or in the namesIn element when a page has more to show first.
export function AgeRoad({rows, summary, events, year, onSelect, missingBudget, printWidth = 0, namesIn}) {
  const [ref, box] = useBox(printWidth);
  const {width, size} = box;
  const measure = useMemo(() => measurer(box), [box]);
  const selected = rows.findIndex(row => row.year === year);
  const stretches = roadStretches(rows, summary, {missingBudget});
  const {plates, named, lanes} = placePlates(events, rows, width, measure);
  const plateHeight = Math.round(size * 1.6), lane = plateHeight + 4;
  const place = index => yearCenter(index, rows.length, width, roadLeft(rows));
  const edge = index => place(index - .5);
  const says = stretches.map(({from, to, label, short}) =>
    `${label || short || 'In retirement'}, ${yearLabel(rows[from].year, rows)} through ${yearLabel(rows[to].year, rows)}.`).join(' ');
  const names = !named && <div className="road-names">
    <h4>What happens at each age</h4>
    <ul>{plates.map(plate => {
      const name = <><b data-tone={plate.tone}>{plate.text}</b><span>{plate.label}, {plate.year}</span></>;
      return <li key={plate.year}>{onSelect
        ? <button type="button" aria-pressed={plate.year === year} onClick={() => onSelect(plate.year)}>{name}</button>
        : <div>{name}</div>}</li>;
    })}</ul>
  </div>;
  return <><div ref={ref} className="age-road" style={{'--plate':plateHeight + 'px', '--road-top':lanes * lane + 'px'}}>
    {plates.map(plate => {
      const Plate = named && onSelect ? 'button' : 'span';
      const half = plate.plateWidth / 2;
      return <Plate key={plate.year} className="road-plate" data-tone={plate.tone} data-side={plate.side} data-year={plate.year}
        {...(!named ? {'aria-hidden':true, title:plate.label} : onSelect && {type:'button', 'aria-pressed':plate.year === year, title:yearLabel(plate.year, rows)})}
        onClick={onSelect && (() => onSelect(plate.year))}
        style={{top:(lanes - 1 - plate.lane) * lane, zIndex:lanes - plate.lane, '--stem':plate.lane * lane + 4 + 'px', '--half':half + 'px',
          ...(plate.side === 'left' ? {right:width - plate.x - half} : {left:plate.x - half})}}>
        <b>{plate.text}</b>{named && <span>{plate.label}<span className="sr-only">, {plate.year}</span></span>}
      </Plate>;
    })}
    <div className="road-bar" role="img" aria-label={says}>
      {stretches.map(run => {
        const from = run.from ? edge(run.from) : 0, to = run.to < rows.length - 1 ? edge(run.to + 1) : width;
        // A label starts past the middle of its first year, clear of the chosen-year line.
        const lead = Math.max(12, place(run.from) + 8 - from);
        const text = [run.label, run.short].find(label => label && measure(label, 700) + lead + 12 < to - from);
        return <span key={run.from} data-kind={run.kind} style={{left:from, width:to - from, paddingLeft:lead}}>{text && <b>{text}</b>}</span>;
      })}
    </div>
    <div className="road-ages" aria-hidden="true">
      {roadTicks(rows, width, selected, measure(plateText(rows.at(-1).year, rows), 700)).map(index => {
        const text = plateText(rows[index].year, rows);
        const left = tickPlace(place(index), measure(text, 700), width);
        return <span key={index} data-selected={index === selected || undefined} style={{left, '--off':place(index) - left + 'px'}}>{text}</span>;
      })}
    </div>
    {selected >= 0 && <i className="road-year" aria-hidden="true" style={{left:place(selected)}}/>}
  </div>{namesIn === undefined ? names : namesIn && createPortal(names, namesIn)}</>;
}

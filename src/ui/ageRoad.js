import { isShortfallYear } from '../finance/engine.js';
import { ageLabel } from './yearLabels.js';

export const ROAD_EDGE = 8;

// Charts under the road use the same edge and a band for each year, so every
// year sits at one place down the page.
export const yearCenter = (index, count, width, left = ROAD_EDGE) => left + (index + .5) * (width - left - ROAD_EDGE) / count;

// Dollar amounts sit in the open space over the working years. When the bars
// start at the left instead, every year moves over to leave them a margin.
export function roadLeft(rows) {
  const retired = rows.findIndex(row => row.phase !== 'accumulation');
  return retired < 0 || retired / rows.length >= .12 ? ROAD_EDGE : 52;
}

// One person shows 60. A couple shows 60/57, first person first.
export const plateText = (year, rows) => ageLabel(year, rows).replace(/^Ages? /i, '').replace(' / ', '/');

/* Runs of years that share one answer. Each year is judged by the same rule as
   the headline. Without a budget there is no answer, so no year is "covered". */
export function roadStretches(rows, summary, {missingBudget = false} = {}) {
  const kind = row => isShortfallYear(row, summary) ? 'short'
    : row.phase === 'accumulation' ? 'before' : missingBudget ? 'unknown' : 'covered';
  const runs = [];
  for (const [index, row] of rows.entries()) {
    const last = runs.at(-1);
    if (last?.kind === kind(row)) last.to = index;
    else runs.push({kind:kind(row), from:index, to:index});
  }
  const firstShort = runs.find(run => run.kind === 'short');
  return runs.map(run => {
    const left = rows.length - 1 - run.from;
    const label = run.kind === 'before' ? 'Before retirement'
      : run.kind === 'unknown' ? ''
      : run.kind === 'covered' ? firstShort ? 'Covered' : 'Expenses covered through age ' + rows.at(-1).age
      : run === firstShort && run.to === rows.length - 1 && left > 0
        ? left === 1 ? 'One more year of expenses to cover' : left + ' more years of expenses to cover'
        : 'Not covered';
    return {...run, label, short:run.kind === 'covered' ? 'Covered' : run.kind === 'short' ? 'Not covered' : ''};
  });
}

function arrange(plates, width, lanes) {
  const placed = [];
  const inside = (x, box) => x >= box.a - 4 && x <= box.b + 4;
  // A line from a higher plate may pass behind a lower plate, never through its name.
  const crosses = (x, plate) => plate.labelWidth > 0 && inside(x, plate.box) && Math.abs(x - plate.x) > plate.plateWidth / 2;
  for (const [i, plate] of plates.entries()) {
    const waiting = plates.slice(i + 1);
    const half = plate.plateWidth / 2;
    const fits = (lane, side) => {
      const box = side === 'right' ? {a:plate.x - half, b:plate.x + half + plate.labelWidth}
        : {a:plate.x - half - plate.labelWidth, b:plate.x + half};
      // The page margin leaves a little room past the road.
      if (box.a < 0 || box.b > width + 4) return null;
      if (placed.some(p => p.lane === lane ? box.a < p.box.b + 8 && p.box.a < box.b + 8
        : p.lane > lane ? crosses(p.x, {...plate, box}) : crosses(plate.x, p))) return null;
      // A label on the left must leave room for the earlier plates.
      if (side === 'left' && plate.labelWidth && waiting.some(p => inside(p.x, box))) return null;
      return {...plate, lane, side, box};
    };
    let found = null;
    for (let lane = 0; lane < lanes && !found; lane++) found = fits(lane, 'right') || fits(lane, 'left');
    if (!found) return null;
    placed.push(found);
  }
  return placed.sort((a, b) => a.year - b.year);
}

// Red for a shortfall, gray where the plan only starts or ends, green for everything else.
export const plateTone = types => types.includes('shortfall') ? 'short'
  : types.every(type => type === 'start' || type === 'end') ? 'end' : 'event';

/* Place an age plate over each milestone year, latest first, then the first and
   last years of the plan in the space that remains. The ages under the road
   already show where the plan starts and ends, so those two plates go first when
   space runs out. If the other names still don't fit, show ages alone and list
   the names underneath. */
export function placePlates(events, rows, width, measure) {
  const left = roadLeft(rows);
  const byYear = new Map();
  for (const event of events) {
    const index = rows.findIndex(row => row.year === event.year);
    if (index < 0) continue;
    if (!byYear.has(event.year)) byYear.set(event.year, {year:event.year, x:yearCenter(index, rows.length, width, left), types:[], names:[]});
    const plate = byYear.get(event.year);
    plate.types.push(event.type);
    if (!plate.names.includes(event.label)) plate.names.push(event.label);
  }
  const plates = [...byYear.values()].map(plate => {
    const text = plateText(plate.year, rows);
    const label = plate.names.join(', ');
    const tone = plateTone(plate.types);
    return {year:plate.year, text, label,
      // Keep the first and last plates on the page.
      x:Math.min(Math.max(plate.x, measure(text, 700, 2) / 2 + 6), width - measure(text, 700, 2) / 2 - 6),
      center:plate.x, plateWidth:Math.max(30, measure(text, 700, 2) + 12), labelWidth:measure(label, tone === 'short' ? 700 : 400) + 6, tone};
  }).sort((a, b) => (a.tone === 'end') - (b.tone === 'end') || b.year - a.year);
  const named = arrange(plates, width, 4) || arrange(plates.filter(plate => plate.tone !== 'end'), width, 4);
  const shown = named || arrange(plates.map(plate => ({...plate, labelWidth:0})), width, 8) || [];
  return {plates:shown, named:!!named, lanes:Math.max(0, ...shown.map(plate => plate.lane + 1))};
}

// A long age such as 90/87 may reach 8 pixels past the road, and no further. More would leave a phone screen.
export const tickPlace = (center, textWidth, width) =>
  Math.max(textWidth / 2 - ROAD_EDGE, Math.min(center, width + ROAD_EDGE - textWidth / 2));

// Ages under the road: a round step that fits, both ends and the chosen year.
export function roadTicks(rows, width, selected, textWidth) {
  const room = textWidth + 12;
  const gap = (width - roadLeft(rows) - ROAD_EDGE) / rows.length;
  const step = [1, 5, 10, 20].find(size => size * gap >= room) || 50;
  const wanted = [selected, 0, rows.length - 1, ...rows.flatMap((row, i) => row.age % step === 0 ? [i] : [])];
  const kept = [];
  for (const index of wanted) if (index >= 0 && kept.every(other => Math.abs(other - index) * gap >= room)) kept.push(index);
  return kept.sort((a, b) => a - b);
}

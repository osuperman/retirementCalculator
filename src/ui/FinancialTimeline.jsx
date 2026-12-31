import { ageLabel, plainDetail, yearLabel } from './yearLabels.js';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { fmtMoneyFull, getDisplayInputs } from '../finance/engine.js';
import { COST_SECTIONS, TIMELINE_SECTIONS } from './navigation.js';
import { moveEvent, timelineEvents } from './timelineModel.js';
import { plateText, plateTone } from './ageRoad.js';
import { AgeRoad } from './AgeRoad.jsx';
import { YearControls } from './ProjectionExplorer.jsx';
import { RetirementRoadmap } from './RetirementRoadmap.jsx';
import { EventPreviewButton } from './SpendingPreviews.jsx';
import { ProjectionBlocker } from './ProjectionNotices.jsx';
import './FinancialTimeline.css';

const isDeposit = event => event.type==='inheritance' || event.type==='sale';
const eventTone = event => event.type==='shortfall' ? 'short' : undefined;

function DateEditor({event, inputs, start, end, onApply, close}) {
  const [error, setError] = useState('');
  const {birthYear, field} = event.edit;
  const claim = field === 'ssAge'; const [date,chooseDate]=useState(event.year);
  const min = claim ? Math.max(start,birthYear + 62) : start;
  const max = claim ? Math.min(end,birthYear + 70) : end;
  return <form className="tl-editor print:hidden" onSubmit={e => {
    e.preventDefault();
    try {
      const next = moveEvent(inputs, event.edit, Number(e.currentTarget.elements.year.value));
      onApply(next);
      close();
    } catch (err) {setError(err.message);}
  }}>
    <label>New year <input name="year" type="number" min={min} max={max} step="1" defaultValue={event.year} onChange={e=>chooseDate(+e.target.value)} required /> {date>=min && date<=max && ageLabel(date,inputs)}</label>
    <button type="submit" className="primary-action">Update plan</button>
    <button className="text-action" type="button" onClick={e => {
      e.currentTarget.closest('.tl-event').querySelector('.tl-change').focus();
      close();
    }}>Cancel</button>
    {error && <p role="alert" className="notice" data-level="problem">{error}</p>}
  </form>;
}

export function FinancialTimeline({inputs, results, real, missingBudget, onYear, onPage, onSection, onCost, onSetting, onStress, onApply, onBudget, onGo, scenarioId, draftKey, selectedYear,onSelectYear,eventPreview}) {
  const [editing, setEditing] = useState(null);
  const rows = results.yearlyData;
  const display = getDisplayInputs(inputs);
  const events = timelineEvents(inputs, results, real);
  const open = (target, year) => {
    if (target.year) return onYear(year);
    if (target.rothOwner) {
      onSelectYear(target.conversionYear);
      return onGo({tab:'roth',mode:'current',view:target.rothOwner});
    }
    if (target.lifestyle) return onBudget();
    if (target.setting) return onSetting(target.setting);
    if (target.cost) return onCost(target.cost);
    if (target.page) return onPage(target.page);
    if (target.stress) return onStress();
    onSection(target.section);
  };
  // On a phone, a year with several events makes the area above taller. Keep the chosen row in place.
  const choose = (plate, year) => {
    const {top} = plate.getBoundingClientRect();
    flushSync(() => onSelectYear(year));
    window.scrollBy({top:plate.getBoundingClientRect().top - top, behavior:'instant'});
  };
  if (!rows.length) return <ProjectionBlocker {...{inputs,results,onSetting,onGo,onYear}}>We need a projection to show your timeline.</ProjectionBlocker>;
  const start = rows[0].year;
  const end = rows.at(-1).year;
  const known = results.summary.calculationValid;
  // Keep an ordinary year chosen on another page without inventing an event for it.
  const index = Math.max(0, rows.findIndex(row => row.year === selectedYear));
  const current = rows[index];
  const now = events.filter(event => event.year === current.year);
  const groups = rows.map(row => ({row, events:events.filter(event => event.year === row.year)})).filter(group => group.events.length);
  const closing=row=>fmtMoneyFull(row.total / (real ? (1 + display.inflation) ** (row.year - start + 1) : 1));
  return <section className="tl-view projection-view" aria-label="Plan milestones">
    {!known && <ProjectionBlocker {...{inputs,results,onSetting,onGo,onYear}}>Complete the projection to see your balances.</ProjectionBlocker>}
    <section className="tl-strip" aria-label={TIMELINE_SECTIONS.years}>
      <h3>{TIMELINE_SECTIONS.years}</h3>
      <p className="tl-quiet"><span className="print:hidden">Choose an age to see that year. Select an event to review or change it.</span>
        {inputs.mode === 'couple' && ' Ages show the primary person first.'}</p>
    </section>
    <div className="pv-trip tl-trip print:hidden">
      <YearControls rows={rows} index={index} onSelect={onSelectYear} label="Milestone year"/>
      {known && <AgeRoad rows={rows} summary={results.summary} events={events} year={current.year} onSelect={onSelectYear} missingBudget={missingBudget}/>}
      {known && <div className="tl-worth"><h4>Year-end portfolio value</h4><strong className="pv-value">{closing(current)}</strong></div>}
      <div className="tl-now" aria-live="polite">
        <p>{now.length ? now.map((event,i) => <b key={i} data-tone={eventTone(event)}>{event.label}</b>) : 'No milestones this year'}</p>
        <button className="text-action" onClick={() => onYear(current.year)}>See {yearLabel(current.year,current)}</button>
      </div>
    </div>
    <div className="tl-body">
      <div className="tl-list" role="table" aria-label="Every milestone">
        <div role="row" className="tl-row tl-head">
          <span role="columnheader">Age</span><span role="columnheader">Year</span><span role="columnheader">What happens</span>
          {known && <span role="columnheader">Year-end portfolio value <span>({real ? 'today’s' : 'future'} dollars)</span></span>}
        </div>
        {groups.map(({row, events:items}) => <div role="row" key={row.year} className="tl-row" data-selected={row === current || undefined}>
          <span role="cell"><button className="tl-plate" data-tone={plateTone(items.map(event => event.type))} aria-pressed={row === current}
            aria-label={ageLabel(row.year,row)+', '+row.year} onClick={e => choose(e.currentTarget,row.year)}><b>{plateText(row.year,rows)}</b></button></span>
          <span role="cell" className="tl-year"><button className="text-action" aria-label={'See '+yearLabel(row.year,row)} onClick={() => onYear(row.year)}>{row.year}</button></span>
          <div role="cell" className="tl-events">{items.map((event,i) => {
            const id = [event.year,event.label,i].join('-');
            const active = editing?.inputs === inputs && editing.id === id;
            const detail = event.detail && plainDetail(event.detail);
            return <div key={id} className="tl-event">
              <button className="text-action tl-name" data-tone={eventTone(event)} onClick={() => open(event.target,row.year)}>{event.label}</button>
              {detail && !isDeposit(event) && <span className="tl-detail">{detail}</span>}
              {event.edit && event.target.cost ? <button className="text-action tl-change print:hidden" onClick={()=>open(event.target)}>Edit in Spending</button> : event.edit && <button className="text-action tl-change print:hidden" aria-expanded={active} aria-label={'Change year for ' + event.label}
                onClick={() => setEditing(active ? null : {inputs,id})}>Change year</button>}
              {detail && isDeposit(event) && <span className="cash-deposit">{detail}</span>}
              {active && <DateEditor event={event} inputs={inputs} start={start} end={end} onApply={onApply} close={() => setEditing(null)} />}
            </div>;
          })}</div>
          {known && <span role="cell" className="tl-money">{closing(row)}</span>}
        </div>)}
      </div>
      <aside className="print:hidden">
        {known && <RetirementRoadmap {...{inputs,results,real,onGo,scenarioId,draftKey}}/>}
        <section className="tl-add"><h3>{TIMELINE_SECTIONS.edit}</h3>
          <button className="text-action" onClick={() => onCost(COST_SECTIONS[0])}>Home sale or mortgage</button>
          <button className="text-action" onClick={() => onCost(COST_SECTIONS[1])}>Care or one-time cost</button>
          <button className="text-action" onClick={() => onCost(COST_SECTIONS[2])}>Move</button>
          <button className="text-action" onClick={() => onSection('Inheritances')}>Inheritance</button>
          <EventPreviewButton preview={{...eventPreview,selectedYear:current.year,onSelectYear}}/>
        </section>
      </aside>
    </div>
  </section>;
}

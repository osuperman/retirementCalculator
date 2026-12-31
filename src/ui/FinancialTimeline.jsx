import { ageLabel, yearLabel } from './yearLabels.js';
import { useState } from 'react';
import { fmtMoneyFull, getDisplayInputs } from '../finance/engine.js';
import { COST_SECTIONS, TIMELINE_SECTIONS } from './navigation.js';
import { moveEvent, timelineEvents } from './timelineModel.js';
import { MilestoneIcon } from './MilestoneIcon.jsx';
import { RetirementRoadmap } from './RetirementRoadmap.jsx';
import { EventPreviewButton } from './SpendingPreviews.jsx';
import { ProjectionBlocker } from './ProjectionNotices.jsx';
import './FinancialTimeline.css';

const isDeposit = event => event.type==='inheritance' || event.type==='sale';

function EventLabel({event,children}) {
  return <span className="tl-milestone">
    <MilestoneIcon type={event.type}/>
    <span>{event.label}{children}</span>
  </span>;
}

function DateEditor({event, inputs, start, end, onApply, close}) {
  const [error, setError] = useState('');
  const {birthYear, field} = event.edit;
  const claim = field === 'ssAge'; const [date,chooseDate]=useState(event.year);
  const min = claim ? Math.max(start,birthYear + 62) : start;
  const max = claim ? Math.min(end,birthYear + 70) : end;
  return <form className="tl-editor" onSubmit={e => {
    e.preventDefault();
    try {
      const next = moveEvent(inputs, event.edit, Number(e.currentTarget.elements.year.value));
      onApply(next);
      close();
    } catch (err) {setError(err.message);}
  }}>
    <label>New year <input name="year" type="number" min={min} max={max} step="1" defaultValue={event.year} onChange={e=>chooseDate(+e.target.value)} required /> {date>=min && date<=max && ageLabel(date,inputs)}</label>
    <button type="submit" className="primary-action">Update plan</button>
    <button className="text-action" type="button" onClick={close}>Cancel</button>
    {error && <p role="alert" className="notice" data-level="problem">{error}</p>}
  </form>;
}

export function FinancialTimeline({inputs, results, real, onYear, onPage, onSection, onCost, onSetting, onStress, onApply, onBudget, onGo, scenarioId, draftKey, selectedYear,onSelectYear,eventPreview}) {
  const [editing, setEditing] = useState(null);
  const rows = results.yearlyData;
  const display = getDisplayInputs(inputs);
  const events = timelineEvents(inputs, results, real);
  const open = target => {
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
  if (!rows.length) return <ProjectionBlocker {...{inputs,results,onSetting,onGo,onYear}}>We need a projection to show your timeline.</ProjectionBlocker>;
  const start = rows[0].year;
  const end = rows.at(-1).year;
  // Carry an ordinary year across from the chart or annual view without
  // inventing an event for it in the milestone list.
  const years = rows.map(row => ({row, events:events.filter(event => event.year === row.year)}));
  const groups = years.filter(group => group.events.length);
  const current = years.find(group => group.row.year === selectedYear) ?? groups[0];
  const dates = years.filter(group => group.events.length || group === current);
  const closing=row=>fmtMoneyFull(row.total / (real ? (1 + display.inflation) ** (row.year - start + 1) : 1));
  return <section className="tl-view" aria-label="Plan milestones">
    {!results.summary.calculationValid && <ProjectionBlocker {...{inputs,results,onSetting,onGo,onYear}}>Complete the projection to see your balances.</ProjectionBlocker>}
    {current && <section className="tl-strip" aria-label={TIMELINE_SECTIONS.years}>
      <h3>{TIMELINE_SECTIONS.years}</h3>
      <p>Choose a year to see what happens together. Select an event below to review the details.</p>
      <div className="tl-dates">{dates.map(group=><button key={group.row.year} aria-pressed={current===group}
        onClick={()=>onSelectYear(group.row.year)}>
        <span><strong>{group.row.year}</strong>{ageLabel(group.row.year,group.row)}</span>
        <span className="tl-milestones">
          {!group.events.length && 'No milestones this year'}
          {group.events.map((event,i)=><EventLabel key={i} event={event}/>)}
        </span>
      </button>)}</div>
      <div className="tl-selected" aria-live="polite">
        <strong>{yearLabel(current.row.year,current.row)}</strong>
        {results.summary.calculationValid && <span>Year-end portfolio value · {closing(current.row)} in {real?'today’s':'future'} dollars</span>}
        {current.events.filter(e=>e.detail && isDeposit(e)).map((event,i)=><strong className="cash-deposit" key={i}>
          <EventLabel event={event}> · {event.detail}</EventLabel>
        </strong>)}
        <button className="text-action" onClick={()=>onYear(current.row.year)}>See {yearLabel(current.row.year,current.row)} →</button>
      </div>
      <EventPreviewButton preview={{...eventPreview,selectedYear:current.row.year,onSelectYear}}/>
      <div className="tl-shortcuts">{current.events.map((event,i)=><button className="text-action" key={i}
        onClick={()=>event.target.year?onYear(current.row.year):open(event.target)}><EventLabel event={event}> →</EventLabel></button>)}</div>
    </section>}
    {results.summary.calculationValid && <RetirementRoadmap {...{inputs,results,real,onGo,scenarioId,draftKey}}/>}
    <section className="tl-add"><h3>{TIMELINE_SECTIONS.edit}</h3>
      <button className="text-action" onClick={() => onCost(COST_SECTIONS[0])}>Home sale or mortgage</button>
      <button className="text-action" onClick={() => onCost(COST_SECTIONS[1])}>Care or one-time cost</button>
      <button className="text-action" onClick={() => onCost(COST_SECTIONS[2])}>Move</button>
      <button className="text-action" onClick={() => onSection('Inheritances')}>Inheritance</button>
    </section>
    <section className="tl-events">
    <h3>{TIMELINE_SECTIONS.events}</h3>
    <p>Choose a year to see the numbers. To change an event, select its name or choose Change year.</p>
    <p className="tl-caption">Year-end portfolio value in {real ? 'today’s dollars' : 'future dollars'}. {inputs.mode === 'couple' && 'Ages show the primary person first.'}</p>
    <ol>{groups.map(({row, events:items}) => <li key={row.year} className="tl-year">
      <button className="tl-year-link" onClick={() => onYear(row.year)}>
        <strong>{row.year} <span aria-hidden="true">→</span></strong>
        <span>{row.spouseAge != null ? 'Ages ' + row.age + ' / ' + row.spouseAge : 'Age ' + row.age}</span>
        {results.summary.calculationValid && <span>{closing(row)}</span>}
      </button>
      <div>{items.map((event,index) => {
        const id = [event.year,event.label,index].join('-');
        const active = editing?.inputs === inputs && editing.id === id;
        return <div key={id} className="tl-event">
          <div>
            <button className={event.target.year ? 'tl-alert' : ''} onClick={() => event.target.year ? onYear(row.year) : open(event.target)}>
              <EventLabel event={event}> <span aria-hidden="true">›</span></EventLabel>
            </button>
            {event.detail && <span className={isDeposit(event)?'cash-deposit':undefined}>{event.detail}</span>}
            {event.edit && event.target.cost ? <button className="text-action tl-change" onClick={()=>open(event.target)}>Edit in Spending</button> : event.edit && <button className="text-action tl-change" aria-expanded={active} aria-label={'Change year for ' + event.label}
              onClick={() => setEditing(active ? null : {inputs,id})}>Change year</button>}
          </div>
          {active && <DateEditor event={event} inputs={inputs} start={start} end={end} onApply={onApply} close={() => setEditing(null)} />}
        </div>;
      })}</div>
    </li>)}</ol>
    </section>
  </section>;
}

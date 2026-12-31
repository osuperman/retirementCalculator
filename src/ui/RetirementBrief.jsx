import { yearWithAge } from './yearLabels.js';
import { retirementBrief } from './planStories.js';
import './RetirementBrief.css';

export function RetirementBrief({ inputs, results, rows, shortfall, real, changed, onChanges, onYear, onGo, onNavigate }) {
  const story = retirementBrief({ inputs, results, rows, shortfall, real });
  const open = () => onGo ? onGo({tab:story.page,kind:story.kind,stress:story.stress}) : onNavigate(story.page);
  return <section className="retirement-brief" aria-label="Your retirement at a glance">
    <h3>Your retirement at a glance</h3>
    <p>{story.text.split(/(\$[\d,]+)/).map((part,index)=>index%2 ? <strong key={index}>{part}</strong> : part)}</p>
    <div className="print:hidden">
      {story.year != null && <button className="text-action" type="button" onClick={() => onYear(story.year)}>See how you’d pay for {yearWithAge(story.year,rows)}</button>}
      <button className="text-action" type="button" onClick={open}>{story.action}</button>
      {changed && <button className="text-action" type="button" onClick={onChanges}>What changed and why?</button>}
    </div>
  </section>;
}

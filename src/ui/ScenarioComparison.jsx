import { fmtMoney, getDisplayInputs, isCoupleMode, normalizeCoupleInputs } from '../finance/engine.js';
import { scenarioChange, scenarioStatus } from './scenarioComparison.js';
import './ScenarioComparison.css';

const SPENDING = ['Spend less', 'Spend the same', 'Spend more'];
const STATUS = {
  lasts: ['✓', until => `Money lasts to age ${until}`],
  close: ['!', until => `Lasts to age ${until}, but close`],
  short: ['✕', until => `Not enough to reach age ${until}`],
  review: ['?', () => 'Needs checking'],
};

export default function ScenarioComparison({ scenarios, inputs, real, onReal, adjust }) {
  const plan = getDisplayInputs(inputs);
  const couple = isCoupleMode(inputs) ? normalizeCoupleInputs(inputs.couple) : null;
  const who = couple ? couple.primary.name || 'Primary' : 'You';
  const planAge = couple ? couple.primary.retirementAge : plan.retirementAge;
  const ages = [...new Set(scenarios.map(s => s.retirementAge))].sort((a, b) => a - b);
  const at = (age, column) => scenarios.filter(s => s.retirementAge === age)[column];
  const value = s => adjust(s.portfolioAtEnd, s.endYear + 1);
  const status = s => scenarioStatus(s, s.realEnd);
  const largest = Math.max(1, ...scenarios.filter(s => s.valid && !s.failed).map(value));
  const base = at(planAge, 1);
  const until = base.endAge ?? plan.planThroughAge;
    const retired = ages.length === 1;
  const later = ages.find(age => age > planAge);
  const perYear = s => `${fmtMoney(s.baseExpenses)} a year`;
  const changes = [
    [`Spend less: ${perYear(at(planAge, 0))}`, at(planAge, 0)],
    [`Spend more: ${perYear(at(planAge, 2))}`, at(planAge, 2)],
    ...(later ? [[`Retire later: age ${later}`, at(later, 1)]] : []),
  ];

  return <section className="scenario-grid-panel">
    <h2>{retired ? 'What if you spend more or less?' : 'How would a different retirement date or budget affect your savings?'}</h2>
    <p className="scenario-answer">
      {couple ? `In your plan, ${who} retires at ${planAge} and you spend` : retired ? 'You’re already retired. Your current budget is' : `In your plan, you retire at ${planAge} and spend`} {perYear(base)}, plus healthcare and any big costs you entered.{' '}
      <strong>{!base.valid ? 'We can’t work this out yet. Check “Your information” for missing details.'
        : base.failed ? `Your money runs short${base.shortAge == null ? '' : ` at age ${base.shortAge}`}, before your plan ends at age ${until}.`
        : `Your money lasts to age ${until}, with ${fmtMoney(value(base))} left.`}</strong>
    </p>
    <h3>If you change one thing</h3>
    <ul className="scenario-changes">{changes.map(([title, s]) => <li key={title}>
      <strong>{title}</strong><span>{scenarioChange(base, s, { value, money: fmtMoney, until })}</span>
    </li>)}</ul>

    <h3>All the combinations</h3>
    <p>Each box shows what you could have left at age {until} or when you might first fall short. {!retired && 'Go down to retire later. '}Go right to spend more. A longer bar means more money left.{couple && ` Age ${until} is ${who}’s age when the plan ends.`}</p>
    <p className="help-note">{real
      ? 'Amounts are at today’s prices, so you can compare them with what things cost now.'
      : <>These are future dollars. They look large because prices rise over time. <button type="button" onClick={onReal}>Show today’s prices</button></>}</p>
    <table className="scenario-grid">
      <caption className="sr-only">Money left at age {until}, by retirement age and yearly spending</caption>
      <thead><tr><th scope="col">When {couple ? who : 'you'} {retired ? 'retired' : couple ? 'retires' : 'retire'}</th>
        {SPENDING.map((label, i) => <th scope="col" key={label}>{label}<small>{perYear(at(ages[0], i))}</small></th>)}</tr></thead>
      <tbody>{ages.map(age => <tr key={age}>
        <th scope="row">Age {age}{!couple && <small>{at(age, 0).yearsOfRetirement} years retired</small>}
          {couple && <small>{couple.spouse.name || 'Spouse'} retires at {couple.spouse.retirementAge}</small>}</th>
        {SPENDING.map((label, i) => {
          const s = at(age, i);
          const kind = status(s);
          const [icon, text] = STATUS[kind];
          const shown = kind === 'lasts' || kind === 'close';
          return <td key={label} data-label={`${label}, ${perYear(s)}`}><div className={`scenario-cell is-${kind}${s === base ? ' is-current' : ''}`}>
            {s === base && <span className="scenario-current">Your plan now</span>}
            <strong>{shown ? fmtMoney(value(s)) : kind === 'short' && s.shortAge != null ? `Runs short at age ${s.shortAge}` : '—'}</strong>
            {shown && <span className="scenario-bar" aria-hidden="true"><i style={{ width: `${Math.max(2, value(s) / largest * 100)}%` }} /></span>}
            <span className="scenario-status"><b aria-hidden="true">{icon}</b> {text(until)}</span>
          </div></td>;
        })}
      </tr>)}</tbody>
    </table>
    <dl className="scenario-key">
      <div><dt>✓ Money lasts to age {until}</dt><dd>All your bills are paid to the end of your plan.</dd></div>
      <div><dt>! Lasts to age {until}, but close</dt><dd>Your bills are paid, but less than 5 years of spending is left at age {until}. A bad market could change that.</dd></div>
      <div><dt>✕ Not enough to reach age {until}</dt><dd>The age in the box is when a bill first can’t be paid.</dd></div>
    </dl>
    <p className="muted">This comparison assumes steady growth. To try years with gains and losses, open “What if markets fall?” To plan for a longer or shorter life, change “Plan until age” under Your information → Basics. Trying options here leaves your plan unchanged. These estimates are for planning only.</p>
  </section>;
}

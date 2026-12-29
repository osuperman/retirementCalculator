import { Fragment, useRef, useState } from 'react';
import { fmtMoney, fmtMoneyFull, getDisplayInputs, isCoupleMode, normalizeCoupleInputs } from '../finance/engine.js';
import { scenarioChange, scenarioStatus } from './scenarioComparison.js';
import './ScenarioComparison.css';

const SPENDING = ['Spend less', 'Spend the same', 'Spend more'];
const STATUS = {
  lasts: ['✓', until => `Money lasts to age ${until}`],
  close: ['!', until => `Lasts to age ${until}, but close`],
  short: ['✕', () => 'You may need more to cover expenses'],
  review: ['?', () => 'Needs checking'],
};

export default function ScenarioComparison({ scenarios, inputs, real, onReal, adjust, onSave }) {
  const [pick,setPick]=useState(null);
  const selectedButton=useRef(null);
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
  const selected=pick?.source===inputs ? at(pick.age,pick.column) : null;
  const later = ages.find(age => age > planAge);
  const perYear = s => `${fmtMoney(s.baseExpenses)} a year`;
  const changes = [
    [`Spend less: ${perYear(at(planAge, 0))}`, at(planAge, 0)],
    [`Spend more: ${perYear(at(planAge, 2))}`, at(planAge, 2)],
    ...(later ? [[`Retire later: age ${later}`, at(later, 1)]] : []),
  ];

  return <section className="scenario-grid-panel">
    <h2>{retired ? 'What if you spend more or less?' : 'How would a different retirement date or budget affect your portfolio?'}</h2>
    <p className="scenario-answer">
      {couple ? `In your plan, ${who} retires at ${planAge} and you spend` : retired ? 'You’re already retired. Your current budget is' : `In your plan, you retire at ${planAge} and spend`} {perYear(base)}, plus healthcare and any big costs you entered.{' '}
      <strong>{!base.valid ? 'We can’t work this out yet. Check “Edit my plan” for missing details.'
        : base.failed ? `Your money runs short${base.shortAge == null ? '' : ` at age ${base.shortAge}`}. Your plan runs through age ${until}.`
        : `Your money lasts to age ${until}, with ${fmtMoney(value(base))} left.`}</strong>
    </p>
    <details className="scenario-one"><summary>If you change one thing</summary>
    <ul className="scenario-changes">{changes.map(([title, s]) => <li key={title}>
      <strong>{title}</strong><span>{scenarioChange(base, s, { value, money: fmtMoney, until })}</span>
    </li>)}</ul></details>

    <h3>Choose a budget{!retired && ' and retirement age'} to compare with your plan</h3>
    <p>Choose any box to preview the difference. Your current plan stays the same. You can save a different budget or retirement age as a new plan.</p>
    <p>Each box shows your portfolio value at age {until} or when expenses could exceed what’s available. A longer bar means a larger ending portfolio.{couple && ` Age ${until} is ${who}’s age when the plan ends.`}</p>
    <p className="help-note">{real
      ? 'Your annual budget and ending portfolio value are in today’s dollars.'
      : <>Budgets are in today’s dollars and ending portfolio value is in future dollars. <button type="button" onClick={onReal}>Show today’s prices</button></>}</p>
    <table className="scenario-grid">
      <caption className="sr-only">Money left at age {until}, by retirement age and yearly spending</caption>
      <thead><tr><th scope="col">When {couple ? who : 'you'} {retired ? 'retired' : couple ? 'retires' : 'retire'}</th>
        {SPENDING.map((label, i) => <th scope="col" key={label}>{label}<small>{perYear(at(ages[0], i))}</small></th>)}</tr></thead>
      <tbody>{ages.map(age => <Fragment key={age}><tr>
        <th scope="row">Age {age}{!couple && <small>{at(age, 0).yearsOfRetirement} years retired</small>}
          {couple && <small>{couple.spouse.name || 'Spouse'} retires at {couple.spouse.retirementAge}</small>}</th>
        {SPENDING.map((label, i) => {
          const s = at(age, i);
          const kind = status(s);
          const [icon, text] = STATUS[kind];
          const shown = kind === 'lasts' || kind === 'close';
          return <td key={label} data-label={`${label}, ${perYear(s)}`}><button type="button"
              aria-pressed={selected===s} ref={selected===s?selectedButton:null}
              onClick={()=>setPick(selected===s ? null : {age,column:i,source:inputs})}
              className={`scenario-cell is-${kind}${s === base ? ' is-current' : ''}`}>
            <span className="sr-only">Age {age}, {perYear(s)}. </span>
            {s === base && <span className="scenario-current">Current plan</span>}
            <strong>{shown ? fmtMoney(value(s)) : kind === 'short' && s.shortAge != null ? `Runs short at age ${s.shortAge}` : '—'}</strong>
            {shown && <span className="scenario-bar" aria-hidden="true"><i style={{ width: `${Math.max(2, value(s) / largest * 100)}%` }} /></span>}
            <span className="scenario-status"><b aria-hidden="true">{icon}</b> {text(until)}</span>
            {selected===s && <span className="scenario-chosen">Selected ✓</span>}
          </button>{selected===s && <div className="scenario-mobile">{preview(s)}</div>}</td>;
        })}
      </tr>{selected?.retirementAge===age && <tr className="scenario-desktop"><td colSpan={4}>{preview(selected)}</td></tr>}</Fragment>)}</tbody>
    </table>
    <dl className="scenario-key">
      <div><dt>✓ Money lasts to age {until}</dt><dd>All your bills are paid to the end of your plan.</dd></div>
      <div><dt>! Lasts to age {until}, but close</dt><dd>Your bills are paid, but less than 5 years of spending is left at age {until}. A bad market could change that.</dd></div>
      <div><dt>✕ You may need more to cover expenses</dt><dd>The age in the box is when your income and available funds could first fall short.</dd></div>
    </dl>
    <p className="muted">This comparison assumes steady growth. To try years with gains and losses, open “Simulate different markets”. To plan for a longer or shorter life, change “Plan until age” under Edit my plan → Basics. These estimates are for planning only.</p>
  </section>;

  function preview(s) {
    return <div className="scenario-focus" role="status">
      <div><b>{s===base?'Your current plan':'Preview'} · {who} · Age {s.retirementAge} · {fmtMoneyFull(s.baseExpenses)} a year</b>
        <p>{s===base ? 'Select a different box to compare a change.' :
          scenarioChange(base,s,{value,money:fmtMoneyFull,until})}</p>
        {s.valid && <span>Projected portfolio value at age {until} · {base.valid && fmtMoneyFull(value(base))+' → '}{fmtMoneyFull(value(s))} in {real?'today’s':'future'} dollars</span>}
      </div>
      {s!==base && s.valid && s.inputs && onSave && <button type="button" className="primary-action"
        onClick={()=>onSave(s.inputs,'Retire at '+s.retirementAge+' · '+perYear(s))}>Save as a new plan</button>}
      <button type="button" className="scenario-close" onClick={()=>{selectedButton.current?.focus(); setPick(null);}}>Close comparison</button>
    </div>;
  }
}

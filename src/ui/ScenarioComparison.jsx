import { Fragment, useId, useRef, useState } from 'react';
import { fmtMoney, fmtMoneyFull, getDisplayInputs, isCoupleMode, normalizeCoupleInputs } from '../finance/engine.js';
import { budgetDifference, previewBudget, scenarioChange, scenarioStatus, roadShare } from './scenarioComparison.js';
import { dollars } from './moneyFormat.js';
import { confirmedZeroSpending } from './planStories.js';
import { ProjectionBlocker } from './ProjectionNotices.jsx';
import './ScenarioComparison.css';

const SPENDING = ['Spend less', 'Spend the same', 'Spend more'];
const STATUS = {
  lasts: until => `Money lasts to age ${until}`,
  close: until => `Lasts to age ${until}, low ending balance`,
  short: () => 'You may need more to cover expenses',
  review: () => 'No estimate for this option',
};

export default function ScenarioComparison({ scenarios, inputs, results, real, onReal, adjust, onSave, onTest, onYear, onPreview, onGo, onSetting }) {
  const [pick,setPick]=useState(null);
  const [draft,setDraft]=useState(null);
  const entry=useRef(null);
  const helper=useId();
  const selectedButton=useRef(null);
  const plan = getDisplayInputs(inputs);
  const zero = confirmedZeroSpending(plan);
  const columns = zero ? [1] : [0,1,2];
  const couple = isCoupleMode(inputs) ? normalizeCoupleInputs(inputs.couple) : null;
  const who = couple ? couple.primary.name || 'Primary' : 'You';
  const planAge = couple ? couple.primary.retirementAge : plan.retirementAge;
  const ages = [...new Set(scenarios.map(s => s.retirementAge))].sort((a, b) => a - b);
  const at = (age, column) => scenarios.filter(s => s.retirementAge === age)[column];
  const value = s => adjust(s.portfolioAtEnd, s.endYear + 1);
  const status = s => scenarioStatus(s, s.realEnd);
  const base = at(planAge, 1);
  const until = base.endAge ?? plan.planThroughAge;
  const retired = ages.length === 1;
  // Every box draws the same ages, so a later date starts farther along the road.
  const along = age => roadShare(age, ages[0], until) + '%';
  const selected=pick?.source===inputs && !pick.custom ? at(pick.age,pick.column) : null;
  const custom=pick?.source===inputs && pick.custom;
  const form=draft?.source===inputs ? draft : {source:inputs,mode:'amount',value:'',age:planAge};
  const change=patch=>{
    setDraft({...form,error:'',...patch});
    setPick(null);
  };
  const submit=event=>{
    event.preventDefault();
    const amount=previewBudget(base.baseExpenses,form.value,form.mode);
    if (amount==null) {
      change({error:form.mode==='percent'
        ? 'Enter a change above −100% that leaves a yearly budget from $0.01 to $1 trillion.'
        : 'Enter a yearly budget from $0.01 to $1 trillion with up to two decimal places.'});
      entry.current.focus();
      return;
    }
    setPick({source:inputs,custom:onPreview(form.age,amount)});
  };
  const later = ages.find(age => age > planAge);
  const perYear = s => dollars.format(s.baseExpenses)+' a year';
  const difference=s=>budgetDifference(base.baseExpenses,s.baseExpenses);
  const changes = [
    ...(zero ? [] : [
      [`Spend less: ${perYear(at(planAge, 0))}`, at(planAge, 0)],
      [`Spend more: ${perYear(at(planAge, 2))}`, at(planAge, 2)],
    ]),
    ...(later ? [[`Retire later: age ${later}`, at(later, 1)]] : []),
  ];

  return <section className="scenario-grid-panel">
    <h2>{zero ? 'Your plan uses $0 a year for everyday retirement costs' : retired ? 'What if you spend more or less?' : 'How would a different retirement date or budget affect your portfolio?'}</h2>
    <p className="scenario-answer">
      {couple ? `In your plan, ${who} retires at ${planAge} and you spend` : retired ? 'You’re already retired. Your current budget is' : `In your plan, you retire at ${planAge} and spend`} {perYear(base)}, plus healthcare and any big costs you entered.{' '}
      <strong>{!base.valid ? 'We couldn’t estimate how long this budget would last.'
        : base.failed ? `Your money runs short${base.shortAge == null ? '' : ` at age ${base.shortAge}`}. Your plan runs through age ${until}.`
        : `Your money lasts to age ${until}, with ${fmtMoney(value(base))} left.`}</strong>
      {!zero && base.valid && !base.failed && <> At today’s prices, you’d have {status(base)==='close' ? 'less than five' : 'at least five'} years of your everyday budget left. Summary also checks early withdrawals.{' '}
        <button type="button" className="text-action" onClick={()=>onYear(base.endYear,'accounts')}>Review {base.endYear} accounts</button></>}
    </p>
    {!base.valid && <ProjectionBlocker {...{inputs,results,onSetting,onGo,onYear}}>Complete your projection to compare retirement budgets.</ProjectionBlocker>}
    <h3>{zero ? retired ? 'Your retirement projection' : 'Choose a retirement age to compare' : 'Choose a budget'+(retired?'':' and retirement age')+' to compare with your plan'}</h3>
    <p className="scenario-intro">These previews leave your current plan unchanged. {real
      ? 'Budgets and portfolio values are in today’s dollars.'
      : 'Budgets are in today’s dollars. Portfolio values are in future dollars.'}
      {couple && ` Age ${until} is ${who}’s age when the plan ends.`}
      {!real && <> <button className="text-action" type="button" onClick={onReal}>Show today’s prices</button></>}
    </p>
    <div className="scenario-custom">
      <form onSubmit={submit} noValidate className="print:hidden" aria-label="Try another amount">
        {!zero && <label>Try another amount
          <select value={form.mode} onChange={event=>change({mode:event.target.value,value:''})}>
            <option value="amount">Yearly budget</option>
            <option value="percent">Percent change</option>
          </select>
        </label>}
        <label>{form.mode==='percent' ? 'Change (%)' : zero ? 'Yearly budget ($)' : 'Amount ($)'}
          <input type="number" step="any" ref={entry} value={form.value} aria-describedby={helper}
            aria-label={form.mode==='percent' ? 'Change (%) from current budget' : zero ? 'Yearly budget ($)' : 'Amount ($) per year'}
            aria-invalid={!!form.error} onChange={event=>change({value:event.target.value})}/>
        </label>
        {!retired && <label>{couple ? who+'’s retirement age' : 'Retirement age'}
          <select value={form.age} onChange={event=>change({age:Number(event.target.value)})}>
            {ages.map(age=><option key={age}>{age}</option>)}
          </select>
        </label>}
        <button type="submit" className="primary-action">Preview amount</button>
      </form>
      <p id={helper} className="scenario-hint">
        {form.error ? <span role="alert">{form.error}</span> : <>
          {form.mode==='percent' && 'Enter −10 to spend 10% less. '}
          {plan.lifestyleBudget?.enabled && 'Examples scale current categories before spending phases and keep the same dates. '}
          {couple && plan.survivorBaseExpenses>0 && !zero && 'The surviving spouse’s budget changes by the same percentage.'}
        </>}
      </p>
      {custom && preview(custom,true)}
    </div>
    <table className="scenario-grid">
      <caption className="sr-only">Money left at age {until}, by retirement age and yearly spending</caption>
      <thead><tr><th scope="col">When {couple ? who : 'you'} {retired ? 'retired' : couple ? 'retires' : 'retire'}</th>
        {columns.map(i => <th scope="col" key={i}>{zero ? 'Confirmed budget' : SPENDING[i]}<small>{perYear(at(ages[0], i))}</small>
          {i!==1 && <small>Preview: {difference(at(ages[0],i))}</small>}</th>)}</tr></thead>
      <tbody>{ages.map(age => <Fragment key={age}><tr>
        <th scope="row">Age {age}{!couple && <small>{at(age, 0).yearsOfRetirement} years retired</small>}
          {couple && <small>{couple.spouse.name || 'Spouse'} retires at {couple.spouse.retirementAge}</small>}</th>
        {columns.map(i => {
          const label = zero ? 'Confirmed budget' : SPENDING[i];
          const s = at(age, i);
          const kind = status(s);
          const text = STATUS[kind];
          const shown = kind === 'lasts' || kind === 'close';
          return <td key={label} data-label={label+', '+perYear(s)+(i===1?'':', Preview: '+difference(s))}><button type="button"
              aria-pressed={selected===s} ref={selected===s?selectedButton:null}
              onClick={()=>setPick(selected===s ? null : {age,column:i,source:inputs})}
              className={`scenario-cell is-${kind}${s === base ? ' is-current' : ''}`}>
            <span className="sr-only">Age {age}, {perYear(s)}. {i!==1 && 'Preview: '+difference(s)}</span>
            {s === base && <span className="scenario-current">Current plan</span>}
            <strong>{shown ? fmtMoney(value(s)) : kind === 'short' && s.shortAge != null ? `Runs short at age ${s.shortAge}` : '—'}</strong>
            {(shown || kind === 'short') && <span className="scenario-road" aria-hidden="true">
              <i style={{ left: along(age), right: 0 }} />
              {kind === 'short' && <i data-kind="short" style={{ left: along(Math.max(age, s.shortAge ?? age)), right: 0 }} />}
            </span>}
            <span className={kind === 'short' ? 'sr-only' : 'scenario-status'}>{kind === 'close' && <b aria-hidden="true">! </b>}{text(until)}</span>
            {selected===s && <span className="scenario-chosen" aria-hidden="true"><span>Selected </span>✓</span>}
          </button>{selected===s && <div className="scenario-mobile">{preview(s)}</div>}</td>;
        })}
      </tr>{selected?.retirementAge===age && <tr className="scenario-desktop"><td colSpan={columns.length+1}>{preview(selected)}</td></tr>}</Fragment>)}</tbody>
    </table>
    <div className="scenario-side">
      {!custom && preview(selected ?? base)}
      {changes.length>0 && <details className="scenario-one">
        <summary>If you change one thing</summary>
        <ul className="scenario-changes">{changes.map(([title, s]) => <li key={title}>
          <strong>{title}</strong><span>Preview: {difference(s)}</span><span>{scenarioChange(base, s, { value, money: fmtMoney, until })}</span>
        </li>)}</ul>
      </details>}
      <dl className="scenario-key">
        <div><dt><i className="scenario-road" aria-hidden="true"><i/></i> Money lasts</dt><dd>Your bills are paid at these ages. Each road ends at age {until}.</dd></div>
        {!zero && <div><dt>! Low ending balance</dt><dd>Your bills are covered, but the balance at age {until} is less than five years of the everyday budget in that column, measured at today’s prices.</dd></div>}
        <div><dt><i className="scenario-road" aria-hidden="true"><i data-kind="short"/></i> You may need more to cover expenses</dt><dd>The age in the box is when your income and available funds could first fall short.</dd></div>
      </dl>
    </div>
    <p className="muted">This comparison assumes steady growth. To try years with gains and losses,{' '}
      <button type="button" className="text-action" onClick={()=>onGo({tab:'risk'})}>simulate different markets</button>.
      To change how long your plan runs,{' '}
      <button type="button" className="text-action" onClick={()=>onSetting({owner:couple?'primary':'individual',fields:['planThroughAge']})}>edit “Plan until age”{couple && ' for '+who}</button>.
      These estimates are for planning only.</p>
  </section>;

  function preview(s,isCustom=false) {
    return <div className="scenario-focus" role="status">
      <div><b>{s===base?'Your current plan':'Preview'}: {who}, age {s.retirementAge}, {perYear(s)}</b>
        {s!==base && <p>{difference(s)} compared with your current budget.</p>}
        <p>{s===base ? zero && retired ? 'This uses your confirmed budget.' : 'Select a different box to compare a change.' :
          scenarioChange(base,s,{value,money:fmtMoneyFull,until})}</p>
        {s.valid && <span>Projected portfolio value at age {until}: {s!==base && base.valid && fmtMoneyFull(value(base))+' → '}{fmtMoneyFull(value(s))} in {real?'today’s':'future'} dollars</span>}
      </div>
      {s!==base && s.valid && base.valid && s.inputs && onTest && <button type="button" className="text-action"
        onClick={()=>onTest({inputs:s.inputs,label:'Preview: Age '+s.retirementAge+', '+perYear(s)})}>Test both in the same markets</button>}
      {s!==base && s.valid && s.inputs && onSave && <button type="button" className="primary-action"
        onClick={()=>onSave(s.inputs,'Retire at '+s.retirementAge+', '+perYear(s))}>Save as a new plan</button>}
      {(selected || isCustom) && <button type="button" className="text-action" onClick={()=>{
        if (isCustom) {setDraft(null);entry.current.focus();}
        else selectedButton.current?.focus();
        setPick(null);
      }}>{isCustom?'Cancel preview':'Close comparison'}</button>}
    </div>;
  }
}

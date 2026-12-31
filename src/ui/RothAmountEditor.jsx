import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { effectiveSsClaimAge, fmtMoneyFull } from '../finance/engine.js';
import { moneyRole } from './moneyRoles.js';
import { ownersFor, scheduleYears } from './rothAnalysis.js';
import { editableRothAmounts, editRothYears, readRothAmount } from './rothAmounts.js';
import { yearInText, yearLabel } from './yearLabels.js';
import './RothAmountEditor.css';

const digits = new Intl.NumberFormat('en-US', {maximumFractionDigits: 2});

function Transfer({amount}) {
  return <strong data-money={moneyRole(amount, 'transfer')}>
    {Number.isInteger(amount) ? fmtMoneyFull(amount) : '$' + digits.format(amount)}
  </strong>;
}

function AmountField({label, value, onChange, error, compact, year}) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const amount = readRothAmount(value);
  const invalid = amount == null && value !== '';
  function adjust(delta) {
    const next = Math.max(0, (amount ?? 0) + delta);
    onChange(String(Math.round(next * 100) / 100));
  }
  return <div className="ra-field" data-conversion-year={year}>
    <label htmlFor={id}>{label}</label>
    <div className="ra-currency">
      <span aria-hidden="true">$</span>
      <input id={id} type="text" inputMode="decimal" autoComplete="off"
        aria-invalid={!!error} aria-describedby={id+'-unit'+(error ? ' '+id+'-error' : '')}
        value={!focused && amount != null ? digits.format(amount) : value}
        onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
        onChange={event=>onChange(event.target.value)}
        onKeyDown={event=>{
          if (!['ArrowUp','ArrowDown'].includes(event.key) || invalid) return;
          event.preventDefault();
          adjust(event.key === 'ArrowUp' ? 1000 : -1000);
        }}/>
      <span id={id+'-unit'} className={compact ? 'sr-only' : ''}>Today’s dollars</span>
      <div className="ra-steps">
        <button type="button" aria-controls={id} aria-label={'Increase '+label+' by $1,000'}
          title="Increase by $1,000" disabled={invalid} onClick={()=>adjust(1000)}>
          <ChevronUp size={16} aria-hidden="true"/>
        </button>
        <button type="button" aria-controls={id} aria-label={'Decrease '+label+' by $1,000'}
          title="Decrease by $1,000" disabled={invalid || amount === 0} onClick={()=>adjust(-1000)}>
          <ChevronDown size={16} aria-hidden="true"/>
        </button>
      </div>
    </div>
    {error && <span className="ra-error" id={id+'-error'}>{error}</span>}
  </div>;
}

function ownerName(plan, owner) {
  return plan.couple[owner].name || (owner === 'primary' ? 'Primary person' : 'Spouse');
}

export function RothAmountEditor({inputs, results, initial = inputs, year, owner: preferred, onTest, onCompare, onBack, reviewRequest, pendingRef}) {
  const form = useRef(null);
  const id = useId();
  const owners = ownersFor(inputs);
  const allYears = scheduleYears(inputs);
  const [amounts, setAmounts] = useState(()=>editableRothAmounts(initial));
  const [original] = useState(amounts);
  const [owner, setOwner] = useState(()=>{
    if (owners.includes(preferred)) return preferred;
    const ages = (allYears.find(row=>row.year === year) ?? allYears[0])?.ages;
    return owners.find(key=>amounts[key][ages?.[key]] > 0) ?? owners.find(key=>ages?.[key] != null) ?? owners[0];
  });
  const [selected, setSelected] = useState(reviewRequest?.actionYear ?? year);
  const [lastRequest, setLastRequest] = useState(reviewRequest);
  const [lastOwner, setLastOwner] = useState(preferred);
  const [last, setLast] = useState(null);
  const [typed, setTyped] = useState(null);
  const [overrides, setOverrides] = useState(reviewRequest ? {} : null);
  const [showErrors, setShowErrors] = useState(false);

  const couple = owner !== 'individual';
  const person = couple ? inputs.couple[owner] : inputs;
  const years = allYears.filter(row=>row.ages[owner] != null);
  const first = years.find(row=>row.year === selected) ?? years[0];
  const start = first?.year;
  const repeat = last != null;
  const range = years.filter(row=>row.year >= start && row.year <= (last ?? start));
  const later = years.filter(row=>row.year > start);
  const beforeSS = later.filter(row=>row.ages[owner] < effectiveSsClaimAge(person.ssAge)).at(-1);
  const amountText = typed ?? amounts[owner][first?.ages[owner]] ?? '';
  const value = readRothAmount(amountText);
  const edits = overrides ?? Object.fromEntries(range.map(row=>[row.year, amountText]));
  const draft = editRothYears(amounts, years, owner, edits);
  const empty = !overrides && amountText === '' && !amounts[owner][first?.ages[owner]];
  const pending=JSON.stringify(empty ? amounts : draft.amounts)!==JSON.stringify(original);
  useEffect(()=>{
    if (!pendingRef || !pending) return;
    pendingRef.current=inputs;
    return ()=>{pendingRef.current=null;};
  },[pendingRef,pending,inputs]);
  const calendar = results?.yearlyData?.length ? results : inputs;
  const label = date=>yearLabel(date, calendar);
  const inText = date=>yearInText(date, calendar);
  const namedOwner = couple ? ownerName(inputs, owner) : null;

  function valid() {
    if (draft.amounts) return true;
    setShowErrors(true);
    requestAnimationFrame(()=>form.current?.querySelector('input[aria-invalid=true]')?.focus());
    return false;
  }

  // Switching view or person carries the whole pending edit forward locally.
  // No plan changes are sent until the separate preview is reviewed.
  function switchView(nextOwner, byYear) {
    if (!empty && !valid()) return;
    if (!empty) setAmounts(draft.amounts);
    setOwner(nextOwner);
    setTyped(null);
    setOverrides(byYear ? {} : null);
    setLast(null);
    setShowErrors(false);
    if (byYear !== annual) requestAnimationFrame(()=>form.current?.querySelector('h3')?.focus());
  }

  function preview(event) {
    event.preventDefault();
    if (!valid() || !first) return;
    const changed = years.find(row=>draft.amounts[owner][row.ages[owner]] !== amounts[owner][row.ages[owner]]);
    onTest(draft.amounts, overrides && changed ? changed.year : start);
  }

  const annual = overrides != null;
  // A return through Projected taxes can switch owners. Carry an existing
  // proposal forward just as the in-form selector does, including invalid text.
  if (reviewRequest!==lastRequest || preferred!==lastOwner) {
    setLastRequest(reviewRequest);
    setLastOwner(preferred);
    if (owners.includes(preferred) && (reviewRequest || owner!==preferred)) {
      if (empty || draft.amounts) {
        if (!empty) setAmounts(draft.amounts);
        setOwner(preferred);
        setTyped(null);
        setOverrides(reviewRequest || annual ? {} : null);
        setSelected(reviewRequest?.actionYear ?? year);
        setLast(null);
        setShowErrors(false);
      } else setShowErrors(true);
    }
  }
  useEffect(()=>{
    if (!reviewRequest) return;
    const frame=requestAnimationFrame(()=>{
      const field=form.current?.querySelector('input[aria-invalid=true]') ??
        form.current?.querySelector('[data-conversion-year="'+reviewRequest.actionYear+'"] input');
      field?.focus({preventScroll:true});
      field?.scrollIntoView({block:'center'});
    });
    return ()=>cancelAnimationFrame(frame);
  },[reviewRequest]);
  const totals = owners.map(key=>({
    key,
    total:allYears.reduce((sum,row)=>{
      if (!annual && owner === key && range.includes(row)) return sum;
      return sum+((draft.amounts ?? amounts)[key][row.ages[key]] ?? 0);
    },0),
  })).filter(row=>annual || row.total > 0);
  const replacing = range.some(row=>amounts[owner][row.ages[owner]] > 0 && amounts[owner][row.ages[owner]] !== value);
  const accounts = person.balance401k > 0 || person.contrib401k > 0
    ? 'The planner uses available pre-tax workplace money first, then traditional IRA money.'
    : 'See how moving money from a traditional IRA to a Roth IRA could affect your costs.';

  return <form ref={form} className="roth-amount-editor" onSubmit={preview}>
    <div className="ra-heading">
      <h3 tabIndex={-1}>{annual ? 'Edit yearly amounts' : 'Try a Roth conversion'}</h3>
      <button type="button" className="text-action" onClick={onBack}>Back to Roth options</button>
    </div>
    <p>{accounts}</p>
    {couple && <div className="ra-field">
      <label htmlFor={id+'-owner'}>Whose account?</label>
      <select id={id+'-owner'} value={owner} aria-describedby={id+'-people'} onChange={event=>switchView(event.target.value, annual)}>
        {owners.map(key=><option key={key} value={key}>{ownerName(inputs,key)}</option>)}
      </select>
      <small id={id+'-people'}>Years show {ownerName(inputs,'primary')}’s age first and {ownerName(inputs,'spouse')}’s age second.</small>
    </div>}
    {!first ? <p role="status">The plan has no retirement years available for {namedOwner ?? 'you'}. Review the retirement date and the final year of your plan.</p>
      : <>
        {annual ? <>
          <p>Enter each year’s target in today’s dollars{couple ? ' for '+namedOwner : ''}. Type 0 to remove a conversion. Years left blank have no conversion.</p>
          <div className="ra-years" role="group" aria-label="Annual Roth targets">
            {years.map(({year:date,ages})=><AmountField key={date} year={date} compact label={label(date)}
              value={overrides[date] ?? amounts[owner][ages[owner]] ?? ''}
              error={showErrors && draft.errors[date]}
              onChange={text=>{
                const next = {...overrides, [date]:text};
                if (text === '' && !amounts[owner][ages[owner]]) delete next[date];
                setOverrides(next);
              }}/>)}
          </div>
        </> : <>
          <div className="ra-fields">
            <div className="ra-field">
              <label htmlFor={id+'-year'}>{repeat ? 'First year' : 'Year to convert'}</label>
              <select id={id+'-year'} value={start} aria-describedby={id+'-timing'} onChange={event=>{
                const date = Number(event.target.value);
                setSelected(date);
                if (repeat && date >= last) setLast(years.find(row=>row.year > date)?.year ?? null);
                setShowErrors(false);
              }}>
                {years.map(row=><option key={row.year} value={row.year}>{label(row.year)}</option>)}
              </select>
              <small id={id+'-timing'}>{first.ages[owner] === person.retirementAge
                ? (couple ? namedOwner+'’s first year of retirement.' : 'Your first year of retirement.')
                : 'The planner tests conversions during retirement.'}</small>
            </div>
            <div>
              <AmountField label={repeat ? 'Amount to convert each year' : 'Amount to convert'} value={amountText}
                onChange={setTyped} error={showErrors && draft.errors[start]}/>
              <button type="button" className="text-action" onClick={onCompare}>Not sure how much to try?</button>
            </div>
            <fieldset className="ra-frequency">
              <legend>How often?</legend>
              <div className="control-switch">
                <button type="button" aria-pressed={!repeat} onClick={()=>setLast(null)}>
                  {!repeat && <span aria-hidden="true">✓ </span>}Once
                </button>
                <button type="button" aria-pressed={repeat} disabled={!later.length}
                  onClick={()=>setLast(last ?? later[0]?.year)}>
                  {repeat && <span aria-hidden="true">✓ </span>}Every year
                </button>
              </div>
              {!later.length && <small>This is the last year available in your plan.</small>}
            </fieldset>
            {repeat && <div>
              <label className="ra-field">Last year
                <select value={last} onChange={event=>setLast(Number(event.target.value))}>
                  {later.map(row=><option key={row.year} value={row.year}>{label(row.year)}</option>)}
                </select>
              </label>
              {beforeSS && <button type="button" className="text-action" onClick={()=>setLast(beforeSS.year)}>Stop before Social Security starts</button>}
            </div>}
          </div>
        </>}
        <div className="ra-readback" role="status">
          {!annual && value != null && <p>You’re testing <Transfer amount={value}/>{couple && ' for '+namedOwner}
            {repeat ? <> each year from {inText(start)} through {inText(last)}. That’s <Transfer amount={value * range.length}/> over {range.length} years in today’s dollars.</>
              : <> in {inText(start)}{!totals.length && ' only'}.</>}</p>}
          {!annual && value != null && replacing && <small>This preview replaces the existing targets in the selected {repeat ? 'years' : 'year'}.</small>}
          {(!annual || draft.amounts) && totals.map(({key,total})=><p key={key}>
            {couple && ownerName(inputs,key)+' · '}{annual || key !== owner ? 'Total requested' : 'Other years in this preview'}{' '}
            <Transfer amount={total}/> in today’s dollars.
          </p>)}
        </div>
        <div className="ra-actions">
          <button type="submit" className="primary-action">Preview taxes and healthcare</button>
          <button type="button" className="text-action" onClick={()=>switchView(owner,!annual)}>
            {annual ? 'Back to one amount' : 'Edit by year'}
          </button>
        </div>
        <small>Your plan won’t change. No money moves.</small>
      </>}
  </form>;
}

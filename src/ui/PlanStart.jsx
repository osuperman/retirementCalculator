import { useId, useRef, useState } from 'react';
import { fieldLabel } from '../finance/fieldLabels.js';
import { readAmount } from './balanceReview.js';
import { roughPlan, samplePlanName, startPlan } from './startPlan.js';
import './PlanStart.css';

const ageFields=['currentAge','retirementAge','planThroughAge'];

function Ages({owner,title}) {
  return <fieldset>
    <legend>{title}</legend>
    <div className="start-ages">
      {ageFields.map(key=>
        <label key={key}>{fieldLabel(key)}
          <input name={owner+key} type="number" inputMode="numeric" required min={1} max={125} step={1}/>
        </label>)}
    </div>
  </fieldset>;
}

const workAmounts=['pay','saving'];
const amountFields=[['savings','Savings and investments today'],['pay','Yearly pay before taxes','Only if you’re still working'],
  ['saving','What you save each year','From that pay'],['social','Yearly Social Security','At full retirement age. Your account at ssa.gov shows a monthly amount. Multiply it by 12.']];

function Amount({name,label,note,error}) {
  const id=useId();
  return <label htmlFor={id}>{label}
    <span className="start-money"><span aria-hidden="true">$</span>
      <input id={id} name={name} inputMode="decimal" maxLength={20} aria-invalid={!!error}
        aria-describedby={[note && id+'-note',error && id+'-error'].filter(Boolean).join(' ') || undefined}/></span>
    {note && <small id={id+'-note'}>{note}</small>}
    {error && <span className="start-error" id={id+'-error'}>{error}</span>}
  </label>;
}

function Amounts({owner,title,errors,children}) {
  return <fieldset>
    <legend>{title}</legend>
    <div className="start-amounts">{amountFields.map(([key,label,note])=>
      <Amount key={key} name={owner+key} {...{label,note}} error={errors[owner+key]}/>)}{children}</div>
  </fieldset>;
}

export function PlanStart({compact,onCreate,onSample,onImport,onBack,onBackup,onReading,warning}) {
  const [couple,setCouple]=useState(false);
  const [error,setError]=useState('');
  const [errors,setErrors]=useState({});
  const form=useRef(null);
  // The browser has already checked the ages. Amounts are needed only for a first answer.
  function submit(event) {
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const ages=owner=>Object.fromEntries(ageFields.map(key=>[key,Number(data.get(owner+key))]));
    const owners=couple ? ['primary','spouse'] : ['primary'];
    const people=Object.fromEntries(owners.map(owner=>[owner,ages(owner)]));
    try {
      if (event.nativeEvent.submitter?.value==='details') return onCreate(startPlan(people.primary,people.spouse ?? null));
      const found={};
      const read=(name,blank)=>{
        const {amount,error:issue}=readAmount(data.get(name),blank);
        if (issue) found[name]=issue;
        return amount;
      };
      for (const owner of owners) for (const [key] of amountFields) {
        const person=people[owner];
        const retired=person.currentAge>=person.retirementAge;
        person[key]=retired && workAmounts.includes(key) ? 0 : read(owner+key,'Enter an amount, or 0 if you have none.');
      }
      const spending=read('spending','Enter a yearly amount above $0.');
      if (spending===0) found.spending='Enter a yearly amount above $0.';
      setErrors(found);
      if (Object.keys(found).length) return requestAnimationFrame(()=>form.current.querySelector('[aria-invalid=true]')?.focus());
      onCreate(roughPlan(people.primary,people.spouse ?? null,spending),true);
    }
    catch (err) { setError(err.message); }
  }
  const spending=<Amount name="spending" label="Yearly spending in retirement" error={errors.spending}
    note="In today’s dollars. Include housing and health costs for now."/>;
  return <div className={compact ? 'start-page compact-layout' : 'start-page'}>
    <header>Retirement Planner <button className="text-action" onClick={onReading}>Reading preferences</button></header>
    <main>
      <div className="start-intro">
        <p>Plan setup</p>
        <h1>Let’s build your retirement plan</h1>
        <p>Answer a few questions to see how long your money could last. Close guesses are fine. You can add the details later.</p>
      </div>
      {warning && <p role="alert" className="notice" data-level="problem">{warning}</p>}
      <div className="start-layout">
        <form ref={form} onSubmit={submit} onChange={event=>{
          setError('');
          const {name}=event.target;
          if (errors[name]) setErrors({...errors,[name]:undefined});
        }}>
          <h2>Who is this plan for?</h2>
          <div className="control-switch start-options" role="group" aria-label="Household">
            <button type="button" aria-pressed={!couple} onClick={()=>{setCouple(false);setError('');setErrors({});}}>Just me</button>
            <button type="button" aria-pressed={couple} onClick={()=>{setCouple(true);setError('');setErrors({});}}>Married couple</button>
          </div>
          <Ages owner="primary" title="Your ages"/>
          <p>If you’re already retired, enter the age you retired. “{fieldLabel('planThroughAge')}” is the last age you want to include.</p>
          <Amounts owner="primary" title="Your money, roughly" errors={errors}>{!couple && spending}</Amounts>
          {couple && <><Ages owner="spouse" title="Your spouse’s ages"/>
            <Amounts owner="spouse" title="Your spouse’s money, roughly" errors={errors}/>
            <fieldset><legend>Spending together</legend><div className="start-amounts">{spending}</div></fieldset></>}
          {error && <p role="alert" className="notice" data-level="problem">{error}</p>}
          <button className="primary-action">See my first answer</button>
          <p>Your first answer counts your savings as a pre-tax 401(k) and uses the planner’s usual rates. Choose Save plan to keep your work in this browser.</p>
          <hr/>
          <p>Want to enter every detail yourself? You need only your ages to start.</p>
          <button className="secondary-action" value="details">Continue to Basics</button>
        </form>
        <aside>
          <h2>What you can add later</h2>
          <ul>
            <li>Each account and what goes into it</li>
            <li>Pensions and other income</li>
            <li>Monthly spending, housing and health costs</li>
          </ul>
          <p>In Help, choose Guided for step-by-step instructions or Compact for less text. Both show the same tools and results.</p>
          <hr/>
          <h2>Other ways to start</h2>
          <button className="text-action" type="button" onClick={onImport}>Import a plan</button>
          <button className="text-action" type="button" onClick={onBackup}>Back up or restore everything</button>
          <button className="text-action" type="button" onClick={onSample}>Explore the sample plan “{samplePlanName}”</button>
          {onBack && <button className="text-action" type="button" onClick={onBack}>Back to your current plan</button>}
        </aside>
      </div>
    </main>
  </div>;
}

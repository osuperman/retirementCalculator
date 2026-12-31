import { useState } from 'react';
import { fieldLabel } from '../finance/fieldLabels.js';
import { samplePlanName, startPlan } from './startPlan.js';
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

export function PlanStart({compact,onCreate,onSample,onImport,onBack,onBackup,onReading,warning}) {
  const [couple,setCouple]=useState(false);
  const [error,setError]=useState('');
  function submit(event) {
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const ages=owner=>Object.fromEntries(ageFields.map(key=>[key,Number(data.get(owner+key))]));
    try { onCreate(startPlan(ages('primary'),couple ? ages('spouse') : null)); }
    catch (err) { setError(err.message); }
  }
  return <div className={compact ? 'start-page compact-layout' : 'start-page'}>
    <header>Retirement Planner <button className="text-action" onClick={onReading}>Reading preferences</button></header>
    <main>
      <div className="start-intro">
        <p>Plan setup</p>
        <h1>Let’s build your retirement plan</h1>
        <p>Start with your ages. Then add account balances, income and expenses to see how long your money could last.</p>
      </div>
      {warning && <p role="alert" className="notice" data-level="problem">{warning}</p>}
      <div className="start-layout">
        <form onSubmit={submit} onChange={()=>setError('')}>
          <h2>Who is this plan for?</h2>
          <div className="control-switch start-options" role="group" aria-label="Household">
            <button type="button" aria-pressed={!couple} onClick={()=>{setCouple(false);setError('');}}>Just me</button>
            <button type="button" aria-pressed={couple} onClick={()=>{setCouple(true);setError('');}}>Married couple</button>
          </div>
          <Ages owner="primary" title="Your ages"/>
          {couple && <Ages owner="spouse" title="Your spouse’s ages"/>}
          <p>If you’re already retired, enter the age you retired. “{fieldLabel('planThroughAge')}” is the last age you want to include.</p>
          {error && <p role="alert" className="notice" data-level="problem">{error}</p>}
          <button className="primary-action">Continue to Basics →</button>
          <p>You’ll start with zero balances, income and expenses. Check the rates in Basics, then enter your own numbers. Choose Save plan to keep your work in this browser.</p>
        </form>
        <aside>
          <h2>What you’ll need</h2>
          <ul>
            <li>Current account balances and contributions</li>
            <li>Income, pension and Social Security estimates</li>
            <li>Monthly spending, housing and health costs</li>
          </ul>
          <p>You can fill in missing details later. In Help, choose Guided for step-by-step instructions or Compact for less text. Both show the same tools and results.</p>
          <hr/>
          <h2>Other ways to start</h2>
          <button className="text-action" type="button" onClick={onImport}>Import a plan →</button>
          <button className="text-action" type="button" onClick={onBackup}>Back up or restore everything →</button>
          <button className="text-action" type="button" onClick={onSample}>Explore the sample plan “{samplePlanName}” →</button>
          {onBack && <button className="text-action" type="button" onClick={onBack}>Back to your current plan</button>}
        </aside>
      </div>
    </main>
  </div>;
}

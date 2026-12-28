import { useEffect, useId, useRef, useState } from 'react';
import { getDisplayInputs, fmtMoneyFull as money } from '../finance/engine.js';
import { annualTotal, budgetAtAge, budgetError, budgetScale, scheduleBudget, setBudget } from '../finance/lifestyle.js';
import { categoryConflict, categoryName, everydayCategories } from '../finance/spendingCategories.js';
import { inputError } from '../finance/inputValidation.js';
import { rateLabel } from './useSpendingSearch.js';
import { confirmAction } from './confirmAction.js';
import { yearSpan } from './yearLabels.js';
import { moneyRole } from './moneyRoles.js';
import './RetirementBudget.css';

const cents = n => Math.round(n*100)/100;
const annualCost = value => <span data-money={moneyRole(value,'out')}>{money(value)}</span>;
const blankItem = () => ({label:'',essential:0,extra:0,from:null,to:null});
function initialBudget(plan) {
  const saved = plan.lifestyleBudget;
  if (!saved) return {enabled:true,level:'desired',simpleAnnual:plan.baseExpenses,phases:[],items:[blankItem()]};
  const scale = budgetScale(plan);
  return {...saved,enabled:true,simpleAnnual:saved.enabled ? saved.simpleAnnual : plan.baseExpenses,
    items:saved.items.map(({desired,essential,...item})=>({...item,
      essential:essential*scale,extra:(desired-essential)*scale}))};
}

function Coverage({inputs,budget}) {
  const [running,start] = useState(false);
  const [result,setResult] = useState(null);
  useEffect(()=>{
    if (!running) return;
    const worker = new Worker(new URL('../finance/pairedMarkets.worker.js',import.meta.url),{type:'module'});
    worker.onmessage = ({data})=>{
      setResult(data);
      if (!data.done) start(false);
    };
    worker.onerror = ()=>{setResult({error:'We couldn’t compare these budgets. Please try again.'});start(false);};
    worker.postMessage({source:0, inputs:['essential','desired'].map(level=>setBudget(inputs,{...budget,level}))});
    return ()=>worker.terminate();
  },[running,inputs,budget]);
  return <section className="rb-coverage">
    <div className="rb-line"><h3>How often would my plan cover every bill?</h3>
      <button onClick={()=>{setResult(null);start(!running);}}>{running?'Cancel comparison':'Compare 500 markets'}</button></div>
    <p>Both budgets use the same 500 simulated markets and include your other expenses. Automatic spending cuts are off. These estimates depend on your assumptions.</p>
    <div role="status">{running ? 'Testing '+(result?.done || 0)+' of 500 markets…' : result?.error}
      {result?.scores && <div className="rb-pair">{result.scores.map((score,i)=><div key={i}>
        {i===0?'Essentials only':'Full desired budget'}<strong>{rateLabel(score)}</strong>
        {score.funded} of 500 funded{score.unresolved>0 && ' · '+score.unresolved+' unresolved, shown as a range'}
      </div>)}</div>}
    </div>
  </section>;
}

function Schedule({plan,budget,inputs}) {
  const year=age=>plan.projectionStartYear+age-plan.currentAge;
  const preview = {lifestyleBudget:budget,baseExpenses:annualTotal(budget,budget.level)};
  const bands = [];
  for (let age=Math.max(plan.currentAge,plan.retirementAge); age<=plan.planThroughAge; age++) {
    const row = budgetAtAge(preview,age);
    const last = bands.at(-1);
    if (last && row.phase===last.phase && last.essential===row.essential && last.desired===row.desired) last.to=age;
    else bands.push({...row,from:age,to:age});
  }
  const peak = Math.max(1,...bands.map(b=>b.desired));
  return <section data-jump="age-budget">
    <div className="rb-line"><h3>Annual spending by age</h3><div className="rb-legend"><i/>Essentials<i/>Extras</div></div>
    <p>Full years in today’s dollars. The plan adjusts for inflation and partial retirement years.
      {plan.survivorBaseExpenses != null && plan.mode==='couple' && ' Your separate survivor budget replaces these amounts after a death and is protected from automatic cuts.'}</p>
    {bands.map(b=><div className="rb-band" key={b.from}>
      <div><b>{yearSpan(year(b.from),year(b.to),inputs)}</b> · {b.phase?.label || 'Base'} ({b.phase?.percent ?? 100}%)</div>
      <div className="rb-track" aria-hidden="true"><i style={{width:b.essential/peak*100+'%'}}/><i style={{width:(b.desired-b.essential)/peak*100+'%'}}/></div>
      <div>{annualCost(b.essential)} essential · <b>{annualCost(b.desired)} total</b></div>
    </div>)}
  </section>;
}

function BudgetPreview({budget,plan,inputs}) {
  const age=Math.max(plan.currentAge,plan.retirementAge);
  const year=plan.projectionStartYear+age-plan.currentAge;
  const first=budgetAtAge(plan,age)?.amount ?? plan.baseExpenses;
  const draft=budgetAtAge({lifestyleBudget:budget,baseExpenses:annualTotal(budget,budget.level)},age);
  const essential=draft?.essential/12;
  const desired=draft?.desired/12;
  const total=draft?.amount;
  const change=cents((total-first)/12);
  const monthly=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2});
  const monthlyCost=value=><span data-money={moneyRole(value*100,'out')}>{monthly(value)}</span>;
  return <div className="rb-preview" role="status">
      <p>{yearSpan(year,year,inputs)} · Full-year amounts at today’s prices</p>
      <div className="rb-overview">
        <div>Current plan{first || plan.lifestyleBudget?.enabled ? <><strong>{monthlyCost(first/12)}/mo</strong>{annualCost(first)} a year</> : <strong>Not entered</strong>}</div>
        <div>Draft · {budget.level==='essential'?'Essentials only':'Desired total'}<strong>{monthlyCost(total/12)}/mo</strong>{annualCost(total)} a year</div>
        {(first>0 || plan.lifestyleBudget?.enabled) && <div>Monthly difference<strong>{change?monthly(Math.abs(change))+(change>0?' more':' less'):'No change'}</strong>Everyday costs only</div>}
      </div>
      <div className="rb-track" aria-hidden="true"><i style={{width:(desired?essential/desired*100:0)+'%'}}/><i style={{width:(desired?(desired-essential)/desired*100:0)+'%'}}/></div>
      <div className="rb-line">
        <div className="rb-legend"><i/>{monthly(essential)} essential<i/>{monthly(desired-essential)} extras</div>
        <span>Full desired budget · {monthlyCost(desired)} a month</span>
      </div>
  </div>;
}

function Editor({plan,inputs,onApply,onSave,message,notify,sample}) {
  const [draft,set] = useState(()=>initialBudget(plan));
  const [unit,setUnit] = useState(plan.lifestyleBudget?.entryUnit===12?12:1);
  const rows=useRef(null);
  const errorId=useId();
  const budget=scheduleBudget({...draft,entryUnit:unit,items:draft.items.map(({extra,...item})=>({...item,
    desired:extra==='' || extra<0 ? null : Number(item.essential)+extra}))});
  const active = plan.lifestyleBudget?.enabled;
  const annualOnly = !active && plan.baseExpenses>0;
  async function removeAmount() {
    if (!await confirmAction('Remove the '+money(plan.baseExpenses)+' annual amount and start with empty categories?', 'Remove amount')) return;
    const reset={baseExpenses:0,lifestyleBudget:null};
    onApply(inputs.mode==='couple'
      ? {...inputs,couple:{...inputs.couple,shared:{...inputs.couple.shared,...reset}}}
      : {...inputs,...reset});
    notify('Annual amount removed. Enter your everyday costs below.');
  }
  const edit = patch=>{set({...draft,...patch});notify('');};
  const change = (group,i,key,value)=>edit({[group]:draft[group].map((row,index)=>index===i?{...row,[key]:value}:row)});
  const remove = (group,i)=>{
    edit({[group]:draft[group].filter((_,index)=>index!==i)});
    if(group==='items') requestAnimationFrame(()=>rows.current?.querySelectorAll('select')[Math.min(i,draft.items.length-2)]?.focus());
  };
  const addCategory = ()=>{
    edit({items:[...draft.items,blankItem()]});
    requestAnimationFrame(()=>rows.current?.querySelectorAll('select')[draft.items.length]?.focus());
  };
  const emptyRow=budget.items.findIndex(item=>!item.label && item.essential===0 && item.desired===0);
  const conflict=emptyRow<0 ? categoryConflict(budget.items) : null;
  const field = (group,i,key,label,kind='number') => {
    const optional = key==='from' || key==='to';
    const cost=key==='essential' || key==='extra';
    const raw=draft[group][i][key];
    const invalid=group==='items' && conflict?.index===i && optional;
    return <label><span>{label}</span>
      <input aria-label={label+' '+(i+1)} type={kind} min={kind==='number'?0:undefined}
        aria-invalid={invalid || undefined} aria-describedby={invalid?errorId:undefined}
        maxLength={kind==='text'?80:undefined} step={cost || key==='percent'?'any':1}
        placeholder={optional ? (key==='from'?'Start':'End') : undefined} value={cost ? (raw ? cents(raw*unit) : '') : raw ?? ''}
        onChange={e=>{
          const v=e.target.value;
          const value=kind==='text'?v:v===''?(optional?null:''):Number(v)/(cost?unit:1);
          change(group,i,key,value);
        }}/>
    </label>;
  };
  const error = draft.items.some(row=>row.extra==='' || row.extra<0 || row.essential==='' || row.essential<0)
    ? 'Finish editing the amount or enter 0 to remove it.' : budgetError(budget);
  const total = annualTotal(budget,budget.level);
  const next=setBudget(inputs,budget);
  const issue = error || (total<=0 ? 'Enter more than $0 for the spending level you want to use.' : inputError(next));
  const apply = ()=>{
    if (issue) return;
    onApply(next);
    notify('Your current plan now uses this detailed budget.');
  };
  const addPhase = ()=>{
    const last = Math.max(plan.currentAge,plan.retirementAge,...budget.phases.map(p=>Number(p.age)));
    const age = budget.phases.length===0 ? last : Math.min(150,last+10);
    edit({phases:[...budget.phases,{label:'Phase '+(budget.phases.length+1),age,percent:100}]});
  };
  return <div className="rb-editor">
    <section data-jump="categories">
      {annualOnly && <div className="rb-source">
        <strong>{sample ? 'Sample plan' : 'Annual amount in this plan'} · {annualCost(plan.baseExpenses)} a year</strong>
        <p>{sample ? 'This example uses a single amount for everyday costs.' : 'This plan has one annual amount for everyday costs and no category breakdown. Its original source wasn’t recorded.'} Applying categories replaces that amount.</p>
        {emptyRow===0 && draft.items.length===1 && <button type="button" onClick={removeAmount}>Remove annual amount</button>}
      </div>}
      <div className="rb-line"><h3>Everyday categories</h3>
        {active && <span className="rb-badge">In use · {plan.lifestyleBudget.level==='essential'?'Essentials':'Desired budget'}</span>}</div>
      <p>Enter essentials and extras at today’s prices. We add them together. Leave ages blank for all of retirement. Each category can cover an age only once.{plan.mode==='couple' && ' Use the primary person’s age for household spending.'}</p>
      <label className="rb-unit">Enter amounts <select value={unit} onChange={e=>setUnit(Number(e.target.value))}><option value={1}>Per month</option><option value={12}>Per year</option></select></label>
      {active && budgetScale(plan)!==1 && <p>These amounts reflect your adjusted spending target.</p>}
      <div ref={rows}>{budget.items.map((item,i)=><div key={i} className="rb-row">
        <label>Category<select aria-label={'Category '+(i+1)} value={item.label}
          aria-invalid={conflict?.index===i || undefined} aria-describedby={conflict?.index===i?errorId:undefined}
          onChange={e=>change('items',i,'label',e.target.value)}>
          <option value="" disabled>Choose a category</option>
          {item.label && !everydayCategories.includes(item.label) && <option value={item.label}>{item.label}</option>}
          {everydayCategories.map(name=><option key={name} disabled={budget.items.some((other,j)=>j!==i && categoryName(other.label)===name && other.from==null && other.to==null)}>{name}</option>)}
        </select></label>
        {field('items',i,'essential','Essential ($)')}
        {field('items',i,'extra','Extras ($)')}{field('items',i,'from','From age')}{field('items',i,'to','To age')}
        <button aria-label={'Remove category '+(i+1)} disabled={budget.items.length===1} onClick={()=>remove('items',i)}>Remove</button>
      </div>)}</div>
      <div className="rb-line">
        <button disabled={budget.items.length>=100 || budget.items.some(item=>!item.label)} onClick={addCategory}>+ Add category</button>
      </div>
      {issue && emptyRow<0 && <p id={errorId} role="alert">{issue}</p>}
      <p>Healthcare, housing, loans and larger bills have their own sections below. The plan calculates taxes automatically.</p>
    </section>
    <section data-jump="apply-budget">
      <div className="rb-line"><h3>Monthly preview</h3>
        <label>Spending level <select aria-label="Preview spending level" value={budget.level} onChange={e=>edit({level:e.target.value})}>
          <option value="desired">Full desired budget</option><option value="essential">Essentials only</option>
        </select></label>
      </div>
      {!issue && <BudgetPreview budget={budget} plan={plan} inputs={inputs}/>}
      {emptyRow>=0 && <p>Choose a category and enter an amount to see your monthly total.</p>}
      <div className="rb-line rb-actions">
        <strong>{budget.level==='essential'?'Essentials only':'Full desired budget'}</strong>
        <button disabled={!!issue} onClick={()=>onSave(next,budget.level==='desired'?'Desired budget':'Essentials only')}>Save as new plan</button>
        <button className="rb-primary" disabled={!!issue} onClick={apply}>Apply budget</button>
      </div>
      <p>Apply budget updates the current plan. Save as new plan keeps a separate copy.</p>
      {active && plan.lifestyleBudget.simpleAnnual>0 && <button onClick={async()=>{
        if (await confirmAction('Use the previous annual amount of '+money(plan.lifestyleBudget.simpleAnnual)+' instead of the categories?', 'Use annual amount')) {
          onApply(setBudget(inputs,{...plan.lifestyleBudget,enabled:false}));
          notify('Previous annual amount restored.');
        }
      }}>Switch back to the previous annual amount</button>}
      {message && <p role="status">{message}</p>}
    </section>
    <section data-jump="phases">
      <div className="rb-line"><h3>Spending phases</h3><button disabled={budget.phases.length>=30} onClick={addPhase}>+ Add phase</button></div>
      <p>To spend 10% less from a certain age, enter 90% for that phase. It applies to essentials and extras until the next phase begins.</p>
      {budget.phases.map((phase,i)=><div className="rb-row rb-phase" key={i}>
        {field('phases',i,'label','Phase name','text')}{field('phases',i,'age','Start age')}{field('phases',i,'percent','Spending (%)')}
        <button aria-label={'Remove phase '+(i+1)} onClick={()=>remove('phases',i)}>Remove</button>
      </div>)}
    </section>
    {!issue && <>
      <Schedule plan={plan} budget={budget} inputs={inputs}/>
      <Coverage key={JSON.stringify([inputs,budget])} inputs={inputs} budget={budget}/>
    </>}
  </div>;
}

export function RetirementBudget(props) {
  const plan=getDisplayInputs(props.inputs);
  const [message,notify] = useState('');
  return <Editor key={JSON.stringify([plan.lifestyleBudget,plan.baseExpenses])} {...props} plan={plan} message={message} notify={notify}/>;
}

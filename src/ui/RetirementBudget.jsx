import { useEffect, useState } from 'react';
import { getDisplayInputs, fmtMoneyFull as money } from '../finance/engine.js';
import { annualTotal, budgetAtAge, budgetError, budgetScale, setBudget } from '../finance/lifestyle.js';
import { rateLabel } from './useSpendingSearch.js';
import { COST_SECTIONS } from './navigation.js';
import { yearSpan } from './yearLabels.js';
import './RetirementBudget.css';

const cents = n => Math.round(n*100)/100;
function initialBudget(plan) {
  const saved = plan.lifestyleBudget;
  if (!saved) {
    const monthly = cents(plan.baseExpenses/12);
    return {enabled:true,level:'desired',simpleAnnual:plan.baseExpenses,phases:[],
      items:[{label:'Everyday spending',essential:monthly,desired:monthly,from:null,to:null}]};
  }
  const scale = budgetScale(plan);
  return {...saved,enabled:true,simpleAnnual:saved.enabled ? saved.simpleAnnual : plan.baseExpenses,
    items:scale === 1 ? saved.items : saved.items.map(item=>({...item,
      essential:cents(item.essential*scale),desired:cents(item.desired*scale)}))};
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
      <div>{money(b.essential)} essential · <b>{money(b.desired)} total</b></div>
    </div>)}
  </section>;
}

function BudgetPreview({budget,plan,issue,total}) {
  const essential=annualTotal(budget,'essential')/12;
  const desired=annualTotal(budget,'desired')/12;
  const change=cents((total-plan.baseExpenses)/12);
  const monthly=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2});
  return <div className="rb-preview" role="status">
    {issue ? <p>{issue}</p> : <>
      <div className="rb-overview">
        <div>Current plan<strong>{monthly(plan.baseExpenses/12)}/mo</strong>{money(plan.baseExpenses)} a year</div>
        <div>Draft · {budget.level==='essential'?'Essentials only':'Desired total'}<strong>{monthly(total/12)}/mo</strong>{money(total)} a year</div>
        <div>Monthly difference<strong>{change?monthly(Math.abs(change))+(change>0?' more':' less'):'No change'}</strong>Before age limits and phases</div>
      </div>
      <div className="rb-track" aria-hidden="true"><i style={{width:essential/desired*100+'%'}}/><i style={{width:(desired-essential)/desired*100+'%'}}/></div>
      <div className="rb-line">
        <div className="rb-legend"><i/>{monthly(essential)} essential<i/>{monthly(desired-essential)} extras</div>
        <span>Full desired budget · {monthly(desired)} a month</span>
      </div>
    </>}
  </div>;
}

function Editor({plan,inputs,onApply,onSave,onPage,onCost,message,notify}) {
  const [budget,set] = useState(()=>initialBudget(plan));
  const active = plan.lifestyleBudget?.enabled;
  const edit = patch=>{set({...budget,...patch});notify('');};
  const remove = (group,i)=>edit({[group]:budget[group].filter((_,index)=>index!==i)});
  const field = (group,i,key,label,kind='number') => {
    const optional = key==='from' || key==='to';
    return <label><span>{label}</span>
      <input aria-label={label+' '+(i+1)} type={kind} min={kind==='number'?0:undefined}
        maxLength={kind==='text'?80:undefined} step={['essential','desired','percent'].includes(key)?'any':1}
        placeholder={optional ? (key==='from'?'Start':'End') : undefined} value={budget[group][i][key] ?? ''}
        onChange={e=>{
          const v=e.target.value;
          const value=kind==='text'?v:v===''?(optional?null:''):Number(v);
          edit({[group]:budget[group].map((row,index)=>index===i?{...row,[key]:value}:row)});
        }}/>
    </label>;
  };
  const error = budgetError(budget);
  const total = annualTotal(budget,budget.level);
  const issue = error || (total<=0 ? 'Enter more than $0 for the spending level you want to use.' : null);
  const apply = ()=>{
    onApply(setBudget(inputs,budget));
    notify('Your current plan now uses this detailed budget.');
  };
  const addPhase = ()=>{
    const last = Math.max(plan.currentAge,plan.retirementAge,...budget.phases.map(p=>Number(p.age)));
    const age = budget.phases.length===0 ? last : Math.min(150,last+10);
    edit({phases:[...budget.phases,{label:'Phase '+(budget.phases.length+1),age,percent:100}]});
  };
  return <div className="rb-editor">
    <section>
      <div className="rb-line"><h3>How much would I spend each month?</h3>
        <label>Preview <select aria-label="Preview spending level" value={budget.level} onChange={e=>edit({level:e.target.value})}>
          <option value="desired">Full desired budget</option><option value="essential">Essentials only</option>
        </select></label>
      </div>
      <BudgetPreview budget={budget} plan={plan} issue={issue} total={total}/>
      <p>Today’s dollars · Your draft stays separate until you apply it or save a new plan. Leave out healthcare, taxes, loan payments and care costs already in your plan.</p>
      {message && <p role="status">{message}</p>}
    </section>
    <section data-jump="categories">
      <div className="rb-line"><h3>Monthly categories</h3>
        <span className="rb-badge">In use · {active ? (plan.lifestyleBudget.level==='essential'?'Essentials':'Desired budget') : 'Simple annual amount'} · {money(plan.baseExpenses)}/yr</span></div>
      <p>Use today’s prices. “Desired” is the total you’d like to spend, including essentials. Leave both ages blank if a cost lasts throughout retirement. If you enter an end age, we include that year.{plan.mode==='couple' && ' Use the primary person’s age for household spending.'}</p>
      {!plan.lifestyleBudget && <p>We’ve put your annual budget in one essential category to start. As you add new categories, reduce that first amount so you don’t count anything twice.</p>}
      {active && budgetScale(plan)!==1 && <p>These monthly amounts reflect your adjusted annual spending target.</p>}
      {budget.items.map((item,i)=><div key={i} className="rb-row">
        {field('items',i,'label','Category','text')}{field('items',i,'essential','Essential ($)')}
        {field('items',i,'desired','Desired total ($)')}{field('items',i,'from','From age')}{field('items',i,'to','To age')}
        <button aria-label={'Remove category '+(i+1)} disabled={budget.items.length===1} onClick={()=>remove('items',i)}>Remove</button>
      </div>)}
      <div className="rb-line">
        <button disabled={budget.items.length>=100} onClick={()=>edit({items:[...budget.items,{label:'',essential:0,desired:0,from:null,to:null}]})}>+ Add category</button>
        {!error && <b>{money(annualTotal(budget,'essential')/12)} essential · {money(annualTotal(budget,'desired')/12)} desired / month</b>}
      </div>
      <p>Totals include all categories before age limits. Leave out costs already in the plan, including taxes, debt payments, <button onClick={()=>onPage('spending')}>healthcare</button>, <button onClick={()=>onCost(COST_SECTIONS[0])}>home costs</button>, <button onClick={()=>onCost(COST_SECTIONS[1])}>care and one-time bills</button>.</p>
    </section>
    <section data-jump="phases">
      <div className="rb-line"><h3>Spending phases</h3><button disabled={budget.phases.length>=30} onClick={addPhase}>+ Add phase</button></div>
      <p>Want to spend 10% less after a certain age? Enter 90% for that phase. Each percentage applies to both amounts in the categories you’re using until the next phase begins. Before the first phase, we use 100%.</p>
      {budget.phases.map((phase,i)=><div className="rb-row rb-phase" key={i}>
        {field('phases',i,'label','Phase name','text')}{field('phases',i,'age','Start age')}{field('phases',i,'percent','Spending (%)')}
        <button aria-label={'Remove phase '+(i+1)} onClick={()=>remove('phases',i)}>Remove</button>
      </div>)}
    </section>
    {error ? <p role="alert">{error}</p> : <>
      <Schedule plan={plan} budget={budget} inputs={inputs}/>
      <Coverage key={JSON.stringify([inputs,budget])} inputs={inputs} budget={budget}/>
    </>}
    <section data-jump="apply-budget">
      <h3>Choose a spending level</h3>
      <div className="rb-line rb-actions">
        <select aria-label="Spending level" value={budget.level} onChange={e=>edit({level:e.target.value})}>
          <option value="desired">Full desired budget</option><option value="essential">Essentials only</option>
        </select>
        <button disabled={!!issue} onClick={()=>onSave(setBudget(inputs,budget),budget.level==='desired'?'Desired budget':'Essentials only')}>Save as new plan</button>
        <button className="rb-primary" disabled={!!issue} onClick={apply}>Apply budget</button>
      </div>
      <p>{issue || money(total)+' per year before age limits and phases. Automatic cuts can reduce extras only.'} To keep your changes, apply them or save a copy before you leave.</p>
      {active && <button onClick={()=>{onApply(setBudget(inputs,{...plan.lifestyleBudget,enabled:false}));notify('Annual spending restored.');}}>Restore simple annual amount ({money(plan.lifestyleBudget.simpleAnnual)})</button>}
    </section>
    {message && <p>{message}</p>}
  </div>;
}

export function RetirementBudget(props) {
  const plan=getDisplayInputs(props.inputs);
  const [message,notify] = useState('');
  return <Editor key={JSON.stringify([plan.lifestyleBudget,plan.baseExpenses])} {...props} plan={plan} message={message} notify={notify}/>;
}

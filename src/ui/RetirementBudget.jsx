import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { getDisplayInputs, fmtMoneyFull as money } from '../finance/engine.js';
import { annualTotal, budgetAtAge, budgetError, budgetFormatError, budgetScale, scheduleBudget, setBudget } from '../finance/lifestyle.js';
import { categoryConflict, categoryName, everydayCategories } from '../finance/spendingCategories.js';
import { inputError } from '../finance/inputValidation.js';
import { rateLabel } from './useSpendingSearch.js';
import { confirmAction } from './confirmAction.js';
import { revealSection } from './revealSection.js';
import { yearSpan } from './yearLabels.js';
import { moneyRole } from './moneyRoles.js';
import { dollars } from './moneyFormat.js';
import { budgetComparisonWarning, budgetDraftChanged, categoryAgeWarning, refreshBudgetDraft, monthlyPreview } from './budgetDraft.js';
import { confirmedZeroSpending } from './planStories.js';
import { SectionRow } from './SectionRow.jsx';
import { BudgetTest, EverydayComparison } from './SpendingPreviews.jsx';
import { budgetEntryAmount, budgetEquivalent } from './budgetEntry.js';
import './RetirementBudget.css';

const levelName=level=>level==='essential' ? 'Essentials only' : 'Essentials and extras';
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
      <button className="text-action" onClick={()=>{setResult(null);start(!running);}}>{running?'Cancel comparison':'Compare 500 markets'}</button></div>
    <p>Both budgets use the same 500 simulated markets and include your other expenses. Automatic spending cuts are off. These estimates depend on your assumptions.</p>
    <div role="status">{running ? 'Testing '+(result?.done || 0)+' of 500 markets…' : result?.error}
      {result?.scores && <div className="rb-pair">{result.scores.map((score,i)=><div key={i}>
        {i===0?'Essentials only':'Essentials and extras'}<strong>{rateLabel(score)}</strong>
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

const monthly = dollars.format;
const difference = change => change ? monthly(Math.abs(change))+(change>0?' more':' less') : 'No change';
function BudgetPreview({budget,preview,inputs}) {
  const {year,first,essential,desired,total,change,hasCurrent}=preview;
  const monthlyCost=value=><span data-money={moneyRole(value*100,'out')}>{monthly(value)}</span>;
  return <div className="rb-preview" role="status">
      <p>{yearSpan(year,year,inputs)} · Full-year amounts at today’s prices</p>
      <div className="rb-overview">
        <div>Current plan{hasCurrent ? <><strong>{monthlyCost(first/12)}/mo</strong>{annualCost(first)} a year</> : <strong>Not entered</strong>}</div>
        <div>Draft · {levelName(budget.level)}<strong>{monthlyCost(total/12)}/mo</strong>{annualCost(total)} a year</div>
        {hasCurrent && <div>Monthly difference<strong>{difference(change)}</strong>Everyday costs only</div>}
      </div>
      <div className="rb-track" aria-hidden="true"><i style={{width:(desired?essential/desired*100:0)+'%'}}/><i style={{width:(desired?(desired-essential)/desired*100:0)+'%'}}/></div>
      <div className="rb-line">
        <div className="rb-legend"><i/>{monthly(essential)} essential<i/>{monthly(desired-essential)} extras</div>
        {budget.level==='essential' && desired>essential && <span>With extras · {monthlyCost(desired)} a month</span>}
      </div>
  </div>;
}

const applied = 'Your current plan now uses this detailed budget.';

function BudgetActions({preview,level,issue,correction,message,inUse,empty,onSave,apply,saveAction}) {
  const bar=useRef(null);
  const confirmation=useRef(null);
  useLayoutEffect(()=>{
    const element=bar.current;
    const editor=element.closest('.rb-editor');
    const root=document.documentElement;
    const viewport=window.visualViewport;
    let frame;
    // Some phones shrink only the visual viewport when the keyboard opens.
    // Leave pinch zoom alone and move only enough to reveal the active field.
    function measure() {
      if (!element.offsetHeight) return;
      const zoomed=viewport && viewport.scale!==1;
      const inset=viewport && !zoomed ? Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop) : 0;
      element.style.setProperty('--rb-keyboard',inset+'px');
      root.style.setProperty('--budget-bar-height',element.offsetHeight+'px');
      const field=document.activeElement;
      if (zoomed || !editor.contains(field) || !field.matches('input,select,button,summary') || element.contains(field)) {
        element.removeAttribute('data-inline');
        return;
      }
      const header=parseFloat(getComputedStyle(editor).getPropertyValue('--workspace-header-height')) || 0;
      const top=Math.max(header,viewport?.offsetTop || 0)+8;
      const bottom=window.innerHeight-inset-8;
      const box=(field.closest('label,.rb-range') || field).getBoundingClientRect();
      // If the keyboard leaves too little space, let the action bar scroll
      // with the form instead of pinning it over the label or focus ring.
      element.toggleAttribute('data-inline',bottom-top < box.height+element.offsetHeight+8);
      const limit=Math.min(bottom,element.getBoundingClientRect().top-8);
      const shift=box.bottom>limit ? box.bottom-limit : Math.min(0,box.top-top);
      if (shift) window.scrollBy(0,shift);
    }
    // The browser may scroll just the input into view after a Tab press.
    function afterFocus() {
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(measure);
    }
    const observer=new ResizeObserver(measure);
    observer.observe(element);
    editor.addEventListener('focusin',afterFocus);
    editor.addEventListener('focusout',afterFocus);
    viewport?.addEventListener('resize',measure);
    viewport?.addEventListener('scroll',measure);
    return ()=>{
      observer.disconnect();
      cancelAnimationFrame(frame);
      editor.removeEventListener('focusin',afterFocus);
      editor.removeEventListener('focusout',afterFocus);
      viewport?.removeEventListener('resize',measure);
      viewport?.removeEventListener('scroll',measure);
      root.style.removeProperty('--budget-bar-height');
    };
  },[]);
  useLayoutEffect(()=>{
    if (message===applied) confirmation.current?.focus({preventScroll:true});
  },[message]);
  return <div ref={bar} className="rb-actions" data-idle={(inUse || empty) && !message || undefined}>
    <div className="rb-feedback" data-level={level}>
      {message && <span ref={confirmation} role="status" tabIndex={-1}>
        {message===applied && saveAction ? 'Budget applied. Choose '+saveAction+' to keep it.' : message}
      </span>}
      {empty && !message && <span>Choose a category and enter an amount to start a draft.</span>}
      {!empty && issue && <span className="rb-issue">{issue}{correction && <> <button className="text-action" type="button" onClick={()=>{
        const input=bar.current.closest('.rb-editor').querySelector('[aria-invalid=true], [data-budget-correction]');
        revealSection(input?.closest('label'),true);
      }}>{correction}</button></>}</span>}
      {!message && !empty && !issue && (inUse ? <strong>Your plan uses this budget</strong> : <>
        <strong>Draft · {level==='essential' && 'Essentials only · '}{monthly(preview.total/12)} a month</strong>
        {preview.hasCurrent && <> · {difference(preview.change)}
          {preview.change!==0 && <span className="rb-baseline"> than your current plan</span>}
        </>}
      </>)}
    </div>
    <button className="text-action" disabled={!!issue} onClick={onSave}>Save as new plan</button>
    <button className="primary-action rb-primary" data-budget-apply="" disabled={!!issue || inUse} onClick={apply}>Apply budget</button>
  </div>;
}

const timings={always:'Every year',from:'Starting at an age',to:'Until an age',both:'Between two ages'};
const timing=({from,to})=>from!=null ? (to!=null ? 'both' : 'from') : to!=null ? 'to' : 'always';

// The calendar dialog already names the one category or phase it edits.
function BudgetGroup({part,label,detail,open,dialog,children}) {
  if (dialog) return <section data-jump={part}>{children}</section>;
  return <details className="rb-disclosure" data-jump={part} open={open}>
    <summary>{label}{detail && <span>{detail}</span>}</summary>
    {children}
  </details>;
}

// Locate the first validation message with the existing rules. A phase or
// plan error doesn't belong on a category, even if two categories also overlap.
function categoryProblem(budget,error,unfinishedRow) {
  if (!error) return null;
  if (unfinishedRow>=0) return {index:unfinishedRow,unfinished:true};
  const rowError=item=>budgetFormatError({...budget,items:[item],phases:[]});
  const index=budget.items.findIndex(item=>rowError(item)===error);
  if (index>=0) {
    const item=budget.items[index];
    if (!item.label) return {index,category:true};
    if (!rowError({...item,from:null,to:null})) return {index,ages:true};
    return {index,amounts:true};
  }
  const conflict=categoryConflict(budget.items);
  if (conflict?.message!==error) return null;
  return {index:conflict.index,category:true,ages:!!categoryName(budget.items[conflict.index].label)};
}

function Editor({plan,inputs,onApply,onSave,message,isSample:sample,draft,edit,changed,discard,eventPreview,returnTo,onCancel,source,onPending,saveAction,editorKey}) {
  const singleRow=source?.index!=null;
  const [unit,setUnit] = useState(plan.lifestyleBudget?.entryUnit===12?12:1);
  const rows=useRef(null);
  const errorId=useId();
  // Hold a row's choice while its ages are edited, so clearing one keeps the field.
  const [heldTiming,setHeldTiming]=useState([]);
  // Keep the test and its confirmation mounted when applying a travel preview.
  const [previousKey,setPreviousKey]=useState(editorKey);
  if (previousKey!==editorKey) {
    setPreviousKey(editorKey);
    setUnit(plan.lifestyleBudget?.entryUnit===12?12:1);
    setHeldTiming([]);
  }
  const budget=scheduleBudget({...draft,entryUnit:unit,items:draft.items.map(({extra,...item})=>({...item,
    desired:extra==='' || extra<0 ? null : Number(item.essential)+extra}))});
  const active = plan.lifestyleBudget?.enabled;
  const annualOnly = !active && plan.baseExpenses>0;
  const zero = confirmedZeroSpending(plan) && !changed;
  function toggleZero() {
    const shared = inputs.mode==='couple' ? inputs.couple.shared : inputs;
    const updated = {...shared};
    if (confirmedZeroSpending(plan)) delete updated.retirementSpendingZeroConfirmed;
    else updated.retirementSpendingZeroConfirmed = true;
    onApply(inputs.mode==='couple' ? {...inputs,couple:{...inputs.couple,shared:updated}} : updated,
      confirmedZeroSpending(plan) ? 'Enter your everyday expenses below.' : 'Your plan now uses $0 for everyday retirement costs.');
  }
  async function removeAmount() {
    if (!await confirmAction('Remove the '+money(plan.baseExpenses)+' annual amount and start with empty categories?', 'Remove amount')) return;
    const reset={baseExpenses:0,lifestyleBudget:null,retirementSpendingZeroConfirmed:false};
    onApply(inputs.mode==='couple'
      ? {...inputs,couple:{...inputs.couple,shared:{...inputs.couple.shared,...reset}}}
      : {...inputs,...reset},'Annual amount removed. Enter your everyday costs below.');
  }
  const change = (group,i,key,value)=>edit({[group]:draft[group].map((row,index)=>index===i?{...row,[key]:value}:row)});
  const remove = (group,i)=>{
    edit({[group]:draft[group].filter((_,index)=>index!==i)});
    if(group==='items') {
      setHeldTiming(heldTiming.filter((_,index)=>index!==i));
      requestAnimationFrame(()=>rows.current?.querySelectorAll('[data-budget-category]')[Math.min(i,draft.items.length-2)]?.focus());
    }
  };
  const addCategory = ()=>{
    edit({items:[...draft.items,blankItem()]});
    requestAnimationFrame(()=>rows.current?.querySelectorAll('[data-budget-category]')[draft.items.length]?.focus());
  };
  const emptyRow=budget.items.findIndex(item=>!item.label && item.essential===0 && item.desired===0);
  const unfinishedRow=draft.items.findIndex(row=>row.extra==='' || row.extra<0 || row.essential==='' || row.essential<0);
  const unfinished=draft.items[unfinishedRow];
  const amountLabel=unfinished && (unfinished.essential==='' || unfinished.essential<0 ? 'Essential' : 'Extras');
  const error = unfinished
    ? 'Enter $0 or more in '+amountLabel+' for '+(unfinished.label || 'category '+(unfinishedRow+1))+'.' : budgetError(budget);
  const problem=categoryProblem(budget,error,unfinishedRow);
  const ageProblem=problem?.ages ? problem.index : -1;
  const phaseIssue=!!error && !problem && budget.phases.length>0;
  const holdTiming=(i,value)=>setHeldTiming(draft.items.map((_,index)=>index===i ? value : heldTiming[index]));
  // Start from the plan's own ages. The budget stays the same until one is changed.
  const chooseTiming=(i,value)=>{
    const {from,to}=draft.items[i];
    const first=from ?? Math.min(Math.max(plan.currentAge,plan.retirementAge),to ?? Infinity);
    const last=to ?? Math.max(plan.planThroughAge,from ?? 0);
    edit({items:draft.items.map((row,index)=>index===i ? {...row,
      from:value==='from' || value==='both' ? first : null,to:value==='to' || value==='both' ? last : null} : row)});
    holdTiming(i,null);
  };
  // Keep both ages in reach while an overlap is corrected, including while typing.
  if (ageProblem>=0 && heldTiming[ageProblem]!=='both') holdTiming(ageProblem,'both');
  const ageWarnings = budget.items.map((item,i)=>i===ageProblem ? '' : categoryAgeWarning(plan,item));
  const field = (group,i,key,label,kind='number') => {
    const optional = key==='from' || key==='to';
    const cost=key==='essential' || key==='extra';
    const raw=draft[group][i][key];
    // The budget validator owns the error. Mark the matching control so
    // Fix budget draft can return to it even from a different page.
    const invalid=group==='phases' ? phaseIssue && (
      key==='label' ? !raw.trim() :
      key==='age' ? !Number.isInteger(raw) || raw<0 || raw>150 || budget.phases.some((p,j)=>j<i && p.age===raw) :
      !Number.isFinite(raw) || raw<0 || raw>500
    ) : problem?.index===i && (optional && problem.ages ||
      cost && (problem.amounts || problem.unfinished && (raw==='' || raw<0)));
    const blank=cost && raw===0 && !draft.items[i].label;
    const equivalent=cost && !blank ? budgetEquivalent(raw,unit) : null;
    const hintId=errorId+'-'+i+'-'+key;
    const description=invalid ? errorId : optional && ageWarnings[i] ? errorId+'-ages-'+i+'-notice' : equivalent ? hintId : undefined;
    const period=unit===12 ? 'per year' : 'per month';
    const accessible=cost ? [label,draft.items[i].label,period,'category '+(i+1)].filter(Boolean).join(', ') : label+' '+(i+1);
    return <label className={cost?'rb-amount':undefined}><span>{label}{cost && ' '+period}</span>
      <input aria-label={accessible} type={kind} min={kind==='number'?0:undefined}
        data-budget-field={key} data-budget-index={i}
        data-budget-correction={group==='items' && !error && total<=0 && i===0 && key==='essential' ? '' : undefined}
        data-budget-current={active && key==='essential' && i===0 ? '' : undefined}
        aria-invalid={invalid || undefined} aria-describedby={description}
        maxLength={kind==='text'?80:undefined} step={cost || key==='percent'?'any':1}
        value={cost ? (blank ? '' : budgetEntryAmount(raw,unit)) : raw ?? ''}
        onChange={e=>{
          const v=e.target.value;
          const value=kind==='text'?v:v===''?(optional?null:''):Number(v)/(cost?unit:1);
          if (optional) holdTiming(i,heldTiming[i] || timing(draft.items[i]));
          change(group,i,key,value);
        }}/>
      {cost && <span id={hintId} className="rb-equivalent" data-zero={raw===0 || undefined}>{equivalent}</span>}
    </label>;
  };
  const total = annualTotal(budget,budget.level);
  const next=setBudget(inputs,budget);
  const issue = error || (total<=0 ? 'Enter more than $0 for the spending level you want to use.' : inputError(next));
  const draftStatus=changed ? (issue ? 'invalid' : 'ready') : null;
  useLayoutEffect(()=>{
    onPending?.(draftStatus);
    return ()=>onPending?.(null);
  },[draftStatus,onPending]);
  const comparisonWarning = !issue && budgetComparisonWarning(inputs,budget);
  const showRowError=problem && (changed || emptyRow<0 || budget.items.length>1);
  const issueInCategory=showRowError && source?.field!=='phases' && (!singleRow || problem.index===source.index);
  const correction=showRowError ? 'Review category '+(problem.index+1)
    : phaseIssue ? 'Review spending phase' : !error && total<=0 ? 'Enter an amount' : null;
  const preview=!issue && monthlyPreview(plan,budget);
  const inUse=active && !changed;
  const apply = ()=>{
    if (issue || inUse) return;
    onApply(next,applied);
  };
  const addPhase = ()=>{
    const last = Math.max(plan.currentAge,plan.retirementAge,...budget.phases.map(p=>Number(p.age)));
    const age = budget.phases.length===0 ? last : Math.min(150,last+10);
    edit({phases:[...budget.phases,{label:'Phase '+(budget.phases.length+1),age,percent:100}]});
  };
  const period=unit===12?'year':'month';
  const level=levelName(budget.level);
  return <div className="rb-editor">
    {!active && !returnTo && <div className={annualOnly || zero?'notice rb-source':'rb-single'}>
        <div className="rb-line">
          <strong>{annualOnly || zero ? (sample ? 'Sample plan' : 'One annual amount') : 'Prefer a single estimate?'}</strong>
          <button className="text-action" type="button" data-budget-current="" onClick={()=>eventPreview.onBudgetEdit('annual')}>
            {annualOnly || zero ? 'Change annual amount' : 'Use one annual amount'}
          </button>
          {annualOnly && emptyRow===0 && draft.items.length===1 && <button className="text-action" type="button" onClick={removeAmount}>Remove annual amount</button>}
        </div>
        {(annualOnly || zero) && <p>To switch to categories, enter the breakdown below. Apply budget replaces your annual estimate.</p>}
    </div>}
    {source?.field!=='phases' && <BudgetGroup part="categories" label="Edit categories" dialog={returnTo} open
      detail={showRowError ? correction : changed ? 'Draft' : null}>
      <div className="rb-line rb-heading">
        <strong>Enter amounts</strong>
        <div className="control-switch rb-units" data-budget-units="" role="group" aria-label="Enter amounts">
          {[1,12].map(value=><button type="button" key={value} aria-pressed={unit===value}
            onClick={()=>setUnit(value)}>{value===1?'Per month':'Per year'}</button>)}
        </div>
      </div>
      {(returnTo || !active && !annualOnly && !zero || plan.mode==='couple') && <p>Use today’s prices.{plan.mode==='couple' && ' Use the primary person’s age for household spending.'}</p>}
      {active && budgetScale(plan)!==1 && <p>These amounts reflect your adjusted spending target.</p>}
      <div className="rb-columns" aria-hidden="true">
        <span>Category</span><span>Essentials ($/{period})</span><span>Extras ($/{period})</span><span>When</span>
      </div>
      <div ref={rows}>{budget.items.map((item,i)=>{
        if (singleRow && i!==source.index) return null;
        const when=heldTiming[i] || timing(item);
        const removeLabel='Remove category '+(i+1);
        const invalid=showRowError && problem.index===i && problem.category;
        return <div key={i} className="rb-row rb-category">
          <label className="rb-choice"><span>Category</span>
            <span className="rb-caption" aria-hidden="true">{item.label || 'Choose a category'}</span>
            <select aria-label={'Category '+(i+1)} value={item.label} data-budget-category={i}
              aria-invalid={invalid || undefined} aria-describedby={invalid?errorId:undefined}
              onChange={e=>change('items',i,'label',e.target.value)}>
              <option value="" disabled>Choose a category</option>
              {item.label && !everydayCategories.includes(item.label) && <option value={item.label}>{item.label}</option>}
              {everydayCategories.map(name=><option key={name} disabled={budget.items.some((other,j)=>j!==i && categoryName(other.label)===name && other.from==null && other.to==null)}>{name}</option>)}
            </select>
          </label>
          {field('items',i,'essential','Essentials ($)')}
          {field('items',i,'extra','Extras ($)')}
          <div className="rb-range" onBlur={e=>{
            if (heldTiming[i] && !e.currentTarget.contains(e.relatedTarget)) holdTiming(i,null);
          }}>
            <label className="rb-choice"><span>When</span>
              <span className="rb-caption" aria-hidden="true">{timings[when]}</span>
              <select aria-label={['When',item.label,'category '+(i+1)].filter(Boolean).join(', ')} value={when}
                onChange={e=>chooseTiming(i,e.target.value)}>
                {Object.entries(timings).map(([value,name])=><option key={value} value={value}>{name}</option>)}
              </select>
            </label>
            {when!=='always' && <div className="rb-ages">
              {when!=='to' && field('items',i,'from','From age')}{when!=='from' && field('items',i,'to','Through age')}
            </div>}
          </div>
          {!singleRow && <button className="rb-remove" type="button" aria-label={removeLabel} title={removeLabel}
            disabled={budget.items.length===1} onClick={()=>remove('items',i)}><Trash2 size={19} aria-hidden="true"/></button>}
          {ageWarnings[i] && <p id={errorId+'-ages-'+i+'-notice'} className="rb-age-warning">{ageWarnings[i]}{' '}
            <button className="text-action" type="button" onClick={()=>rows.current.children[singleRow?0:i].querySelector('[data-budget-field='+(item.from>plan.planThroughAge?'from':'to')+']').focus()}>Edit ages</button>
          </p>}
          {showRowError && problem.index===i && <p id={errorId} role="alert" className="notice" data-level="problem">{issue}</p>}
        </div>;
      })}</div>
      {!singleRow && <div className="rb-line">
        <button className="text-action" disabled={budget.items.length>=100 || budget.items.some(item=>!item.label)} onClick={addCategory}>+ Add category</button>
      </div>}
      {!zero && issue && !problem && !phaseIssue && <p id={errorId} role="alert" className="notice" data-level="problem">{issue}</p>}
      {!returnTo && !active && !annualOnly && !zero && <p>Enter healthcare, housing, loans and one-time costs separately. The plan calculates taxes automatically.</p>}
      {!active && !annualOnly && !changed && <div className="notice">
        <div className="rb-line">
          <strong>{confirmedZeroSpending(plan) ? 'Everyday retirement costs · $0 confirmed' : 'No everyday expenses in retirement?'}</strong>
          <button className="text-action" type="button" onClick={toggleZero}>{confirmedZeroSpending(plan) ? 'Undo $0 confirmation' : 'Confirm $0 a year'}</button>
        </div>
        <p>Only confirm $0 if you expect no everyday costs. Healthcare, housing and other bills entered separately still count.</p>
      </div>}
    </BudgetGroup>}
    {!singleRow && <BudgetGroup part="level" label="Choose what to include"
      detail={changed && budget.level!==plan.lifestyleBudget?.level ? 'Draft · '+level : level} dialog={returnTo}>
      <div className="rb-line">
        <label>Spending level <select aria-label="Spending level" value={budget.level} onChange={e=>edit({level:e.target.value})}>
          <option value="desired">Essentials and extras</option><option value="essential">Essentials only</option>
        </select></label>
      </div>
      {preview && <p>{preview.desired===preview.essential
        ? <>Extras are $0 in {preview.year}. Both levels give the same budget that year.</>
        : <>In {preview.year}, choosing {budget.level==='essential'?'essentials and extras adds ':'essentials only removes '}
          {monthly(preview.desired-preview.essential)} a month for extras.</>}</p>}
      {!returnTo && active && plan.lifestyleBudget.simpleAnnual>0 && <div><button className="text-action" onClick={async()=>{
        if (await confirmAction('Use the previous annual amount of '+money(plan.lifestyleBudget.simpleAnnual)+' instead of the categories?', 'Use annual amount')) {
          onApply(setBudget(inputs,{...plan.lifestyleBudget,enabled:false}),'Previous annual amount restored.');
        }
      }}>Switch back to the previous annual amount</button></div>}
      {!returnTo && !issue && !comparisonWarning && <Coverage key={JSON.stringify([inputs,budget])} inputs={inputs} budget={budget}/>}
    </BudgetGroup>}
    {(!singleRow || source.field==='phases') && <BudgetGroup part="phases" label="Change spending by age" dialog={returnTo}
      detail={phaseIssue ? 'Review spending phase' : budget.phases.length ? budget.phases.length+(budget.phases.length===1?' phase':' phases') : null}>
      <div className="rb-line"><h3>Spending phases</h3>{!singleRow && <button className="text-action" disabled={budget.phases.length>=30} onClick={addPhase}>+ Add phase</button>}</div>
      <p>To spend 10% less from a certain age, enter 90% for that phase. It applies to essentials and extras until the next phase begins.</p>
      {budget.phases.map((phase,i)=>(!singleRow || source.index===i) && <div className="rb-row rb-phase" key={i}>
        {field('phases',i,'label','Phase name','text')}{field('phases',i,'age','Start age')}{field('phases',i,'percent','Spending (%)')}
        {!singleRow && <button className="text-action" aria-label={'Remove phase '+(i+1)} onClick={()=>remove('phases',i)}>Remove</button>}
      </div>)}
      {phaseIssue && !returnTo && <p id={errorId} role="alert" className="notice" data-level="problem">{issue}</p>}
      {!returnTo && !issue && <Schedule plan={plan} budget={budget} inputs={inputs}/>}
    </BudgetGroup>}
    {!returnTo && comparisonWarning && <section className="rb-coverage">
        <h3>Before comparing markets</h3>
        <p className="rb-issue">{comparisonWarning}</p>
      </section>}
    {!returnTo && <BudgetTest preview={eventPreview}/>}
    {!singleRow && (changed || returnTo) && <section data-jump="apply-budget">
      <div className="rb-line"><h3 tabIndex={-1}>Review budget draft</h3>
        {!returnTo && <button className="text-action" type="button" onClick={async()=>{
          if (!await confirmAction('Discard your unapplied budget entries? Your current plan will stay as it is.','Discard draft')) return;
          discard();
          revealSection(rows.current?.querySelector('select'),true);
        }}>Discard budget draft</button>}
      </div>
      {preview && <BudgetPreview budget={budget} preview={preview} inputs={inputs}/>}
      {emptyRow>=0 && !zero && <p>Choose a category and enter an amount to see your monthly total.</p>}
      {!returnTo && <p>Apply budget updates your current plan. Save as new plan keeps the draft in a separate copy.</p>}
    </section>}
    {returnTo && <div className="source-actions">
      {issue && !issueInCategory && <span role="alert">{issue}</span>}
      <button type="button" className="primary-action" disabled={!!issue || inUse} onClick={apply}>Apply and return to {returnTo}</button>
      <button className="text-action" type="button" onClick={onCancel}>Cancel</button>
    </div>}
    {!returnTo && !zero && <BudgetActions {...{preview,correction,message,inUse,apply,saveAction}}
      empty={!changed && !active && emptyRow===0 && draft.items.length===1}
      issue={unfinished ? 'Fix the amount before applying.' : issue} level={budget.level}
      onSave={()=>onSave(next,level,'budget')}/>}
  </div>;
}

// A calendar edit is isolated until Apply. The main editor may already have an unapplied draft.
export function CalendarCategories({inputs,plan,onApply,onCancel,returnTo,source}) {
  const [original]=useState(()=>initialBudget(plan));
  const [draft,setDraft]=useState(original);
  return <Editor {...{inputs,plan,draft,onApply,onCancel,returnTo,source}} changed={budgetDraftChanged(original,draft)}
    edit={patch=>setDraft(current=>({...current,...patch}))}/>;
}

// A first save assigns an ID without opening a different plan.
const budgetKey=(plan,draftKey)=>JSON.stringify([draftKey,plan.mode,plan.lifestyleBudget,plan.baseExpenses]);

export function RetirementBudget({title,summary,plan,draftKey,onApply,onPending,...props}) {
  const key=budgetKey(plan,draftKey);
  const scope=JSON.stringify([draftKey,plan.mode]);
  const [state,setState]=useState(()=>refreshBudgetDraft(null,initialBudget(plan),scope,key));
  const changed=budgetDraftChanged(state.original,state.draft);
  useEffect(()=>{
    if (!changed) return;
    const warn=event=>{event.preventDefault();event.returnValue=true;};
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[changed]);
  if (state.key!==key) {
    setState(refreshBudgetDraft(state,initialBudget(plan),scope,key));
    return null;
  }
  const edit=patch=>setState({...state,draft:{...state.draft,...patch},message:''});
  const discard=()=>setState({...state,draft:state.original,message:'Budget draft discarded.'});
  const apply=(next,message)=>{
    const updated=getDisplayInputs(next);
    setState({...refreshBudgetDraft(null,initialBudget(updated),scope,budgetKey(updated,draftKey)),message});
    onApply(next);
  };
  const check=[summary.check,changed && 'Changes not applied'].filter(Boolean).join(' · ');
  return <>
    <SectionRow title={title} {...summary} check={check}/>
    <EverydayComparison preview={props.eventPreview} editor/>
    <Editor key={scope} editorKey={state.editorKey} {...props} plan={plan} draft={state.draft} edit={edit} changed={changed} discard={discard}
      message={state.message} onApply={apply} onPending={onPending}/>
  </>;
}

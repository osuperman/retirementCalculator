import { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { fmtMoneyFull } from '../finance/engine.js';
import { propertyHousehold } from '../finance/propertyDebt.js';
import { Dialog } from './Dialog.jsx';
import { ToolDialog } from './PlannerTools.jsx';
import { EntryDialog } from './PropertyDebt.jsx';
import { SectionRow } from './SectionRow.jsx';
import { stressFigures } from './stressModel.js';
import { dollars } from './moneyFormat.js';
import { moneyRole } from './moneyRoles.js';
import { yearInText, yearLabel, yearSpan } from './yearLabels.js';
import { hasRetirementSpending } from './planStories.js';
import { eventPreview, existingCost, inPlan, spendingLevels, travelPeriod } from './spendingPreviews.js';
import './SpendingPreviews.css';

const money=dollars.format;
const months=Array.from({length:12},(_,i)=>new Date(2026,i,1).toLocaleString('en-US',{month:'long'}));
const kinds={expense:'One-time cost',gift:'Cash gift',property:'Additional property',travel:'Extra travel'};
const cost=value=><span data-money={moneyRole(value*100,'out')}>{money(value)}</span>;

function BudgetNotes({preview,data}) {
  const {levels,phase,only,extras}=data;
  const current=inPlan(data);
  return <>
    {extras!=null && <p className="budget-breakdown">
      {extras>0 ? only
        ? <>Essentials only. Including extras would add {cost(extras)} a year.</>
        : <>{cost(levels[0].annual)} for essentials and {cost(extras)} for extras a year.</>
        : current.annual>0
          ? <>All spending goes to essentials. Extras are {cost(extras)}.</>
          : <>No everyday costs apply at this age.</>}
      {phase && <> Includes the {phase.label} phase ({phase.percent}%).</>}
    </p>}
    <p className="budget-context">Healthcare, taxes, housing, loans and one-time costs are separate.
      {preview.inputs.mode==='couple' && ' These are household amounts before any survivor adjustment.'}</p>
    {preview.appliedAnnual && <p role="status">Annual amount applied to the current plan. Save your plan to keep it.</p>}
  </>;
}

function TestResult({preview,data,editor}) {
  const {inputs,spendingResult:search}=preview;
  const {year,levels,tested,extras}=data;
  const trial=tested && levels.at(-1);
  const caution=<p>This test uses your plan’s returns before automatic spending cuts and may leave little cushion.</p>;
  return <>
    {!tested ? <p>{!search ? 'Checking spending levels…' : search.zeroFailed
      ? 'Even with everyday costs at $0, the plan shows a shortfall. Review your other expenses and income.'
      : 'No tested amount is available. Review the spending test in Summary.'}</p> : editor ? <>
      <p><strong>Preview only. Your plan stays the same</strong></p>
      <p className="budget-trial"><span>{cost(trial.monthly)} a month</span><span>{cost(trial.annual)} a year</span></p>
      <p>{yearLabel(year,inputs)}. Full year at today’s prices. Your plan still uses {cost(inPlan(data).monthly)} a month.</p>
      {caution}
    </> : <p><strong>Tested budget</strong> {cost(trial.monthly)} a month, {cost(trial.annual)} a year. Preview only.</p>}
    {preview.budgetPending && editor && <p>This test uses your applied budget. Apply your draft to test the changes.</p>}
    <p><strong>How the test works.</strong> The planner tests budgets in $500 steps and shows the highest amount that covered the bills in this test.</p>
    {(!editor || !tested) && caution}
    {tested && extras!=null && <p>The test scales each category by the same percentage.
      {money(search.amount)!==money(trial.annual) && <> The annual target of {cost(search.amount)} becomes {cost(trial.annual)} after the dates and spending phase for {yearLabel(year,inputs)} are applied.</>}</p>}
    {search?.status==='capped' && <p>The highest amount tested covered the bills.</p>}
    {search?.unresolved>0 && <p>Some tests could not finish.</p>}
    <div className="budget-actions">
      <button type="button" className="text-action budget-link print:hidden" onClick={()=>preview.onBudgetEdit('try')}>Try another amount</button>
      <EventPreviewButton preview={preview} travel/>
    </div>
  </>;
}

export function BudgetTest({preview}) {
  const [open,setOpen]=useState(false);
  const id=useId();
  const data=spendingLevels(preview.inputs,preview.results,preview.spendingResult);
  const trial=data?.tested && data.levels.at(-1);
  const row=trial ? {value:fmtMoneyFull(trial.annual)+' a year',amount:trial.annual,detail:preview.budgetPending ? 'Uses your applied budget' : 'Preview only'}
    : {value:!data ? 'Everyday costs not entered' : preview.spendingResult ? 'No amount available' : 'Checking spending levels…'};
  const title='Test a different budget';
  // Trying another amount opens a different page, so close this screen first.
  const onBudgetEdit=part=>{setOpen(false);preview.onBudgetEdit(part);};
  return <div className="fold">
    <SectionRow as="button" type="button" aria-haspopup="dialog" aria-controls={id} title={title} {...row} onClick={()=>setOpen(true)}/>
    <Dialog id={id} open={open} title={title} onClose={()=>setOpen(false)}>
      <div className="budget-experiment" data-budget-test="">
        {data ? <TestResult preview={{...preview,onBudgetEdit}} data={data} editor/> :
          <p>Enter everyday costs that apply during retirement or confirm $0 before testing another amount.</p>}
      </div>
    </Dialog>
  </div>;
}

export function EverydayComparison({preview,editor=false,heading=true}) {
  const {inputs,results,spendingResult:search}=preview;
  const data=spendingLevels(inputs,results,search);
  if (!data) return editor ? null : <p className="notice"><strong>How the spending test works.</strong> Enter everyday costs in Spending. The planner tests different amounts in $500 steps before automatic cuts, leaving your current budget unchanged.</p>;
  const {year,levels,only,extras}=data;
  const detailed=extras!=null;
  const current=inPlan(data);
  const context=<p className="budget-context">{yearLabel(year,inputs)}. <span className="budget-today">Full year at today’s prices</span></p>;
  if (editor) return <div className="everyday-comparison budget-answer">
    <h3>Everyday budget in your plan</h3>
    {context}
    <div className="current-budget">
      <span className="budget-monthly">{cost(current.monthly)} <span className="budget-unit">a month</span></span>
      <span className="budget-annual">{cost(current.annual)} <span className="budget-unit">a year</span></span>
      {current.label==='Confirmed budget' && <span>Confirmed</span>}
    </div>
    <BudgetNotes preview={preview} data={data}/>
  </div>;

  const other=extras>0 ? levels[only ? 1 : 0] : null;
  const link=(label,part)=><button type="button" className="text-action budget-link print:hidden" onClick={()=>preview.onBudgetEdit(part)}>{label}</button>;
  function line(level,active,essential) {
    return <tr className={active?'current-budget':undefined}>
      <th scope="row">
        {active && detailed && <strong>Current budget</strong>}
        <div className="budget-label">
          <span className={active && detailed?'budget-detail':undefined}>
            {detailed ? (essential?'Essentials only':'Essentials and extras') : level.label==='Confirmed budget'?'Confirmed $0':'Current budget'}
          </span>
          {detailed ? essential ? link('Edit essentials','essential') : link('Edit categories','categories')
          : link('Edit annual amount','annual')}</div>
      </th>
      <td><span aria-hidden="true" className="basis-label">Monthly</span>{cost(level.monthly)}</td>
      <td><span aria-hidden="true" className="basis-label">Annual</span>{cost(level.annual)}</td>
    </tr>;
  }
  return <div className="everyday-comparison">
    {heading && <h3>Everyday spending in retirement</h3>}
    {context}
    <table aria-label="Everyday costs at the start of retirement">
      <thead><tr><th scope="col">Budget</th><th scope="col">Monthly</th><th scope="col">Annual</th></tr></thead>
      <tbody>{line(current,true,only)}{other && line(other,false,!only)}</tbody>
    </table>
    <BudgetNotes preview={preview} data={data}/>
    {preview.budgetPending && <p role="status">These are the amounts in your plan. Your budget draft hasn’t been applied.</p>}
    {detailed && <div className="budget-actions">{link('Choose what to include','level')}{link('Change spending by age','phases')}</div>}
    <div className="budget-test"><TestResult preview={preview} data={data}/></div>
  </div>;
}

function PreviewResult({trial,draft,inputs,results,real,propertyPending,canApply}) {
  const {projection,plan,first,propertyCosts}=trial;
  const {kind,amount,property,month,year}=draft;
  const before=stressFigures(results,inputs,real);
  const after=stressFigures(projection,plan,real);
  const gap=value=>value.firstGap?yearLabel(value.firstGap,results):'None';
  const propertyNote=propertyCosts && <>
    <p><strong>{property.name}</strong>: Purchase price {money(property.value)}. Cash at purchase {cost(propertyCosts.purchaseCash)}.
      {' '}Mortgage {money(property.balance)}. Payments in the purchase year {cost(propertyCosts.payments)}. These are purchase-year dollars.</p>
    <p>At today’s prices, ownership costs {cost(property.annualCosts)} a year and after-tax rent is {money(property.annualRent)} a year.
      {property.saleYear ? <> Both stop with the January sale in {yearInText(property.saleYear,inputs)}.</> : ' No sale planned.'}
      {' '}Property equity stays outside the portfolio.</p>
  </>;
  return <div className="event-answer" role="status">
    <h3>{after.firstGap?'First projected shortfall in '+yearInText(after.firstGap,plan):'Bills covered through '+yearInText(after.end,plan)}</h3>
    <p>First affected year: {yearLabel(first,inputs)}</p>
    {propertyNote || (kind==='travel'
      ? <p>Extra travel: {cost(amount)} a month or {cost(amount*12)} a full year at today’s prices, before spending phases and partial years.</p>
      : <p>{kinds[kind]}: {cost(amount)} once in {months[month-1]} {yearInText(year,inputs)}, in that year’s dollars.
        {draft.replace && ' This replaces the existing one-time cost.'}</p>)}
    <table aria-label="Effect on the projection">
      <thead><tr><th scope="col">Result</th><th scope="col">Current</th><th scope="col">Preview</th></tr></thead>
      <tbody>
        <tr><th scope="row">First shortfall</th><td>{gap(before)}</td><td>{gap(after)}</td></tr>
        <tr><th scope="row">Ending portfolio value</th><td>{fmtMoneyFull(before.total)}</td><td>{fmtMoneyFull(after.total)}</td></tr>
        {(before.firstGap || after.firstGap) && <tr><th scope="row">Total bills left unpaid</th>
          {[before,after].map((run,i)=><td key={i} data-money={moneyRole(run.unpaid,'gap')}>{fmtMoneyFull(run.unpaid)}</td>)}</tr>}
      </tbody>
    </table>
    <p>Through {yearInText(after.end,inputs)} in {real?'today’s':'future'} dollars, using the returns in this plan.</p>
    {propertyPending && <p className="notice" data-level="warning">This preview and any copy exclude the property draft in Spending.
      {kind==='property' && ' Apply or discard that draft before adding another property to the current plan.'}</p>}
    <p>Changes not applied. {canApply && 'Apply to edit your current plan, then save it separately. '}Saving a copy leaves your current plan open.</p>
  </div>;
}

function EventDialog({preview,travel,onClose,onUse}) {
  const {inputs,results,real,selectedYear,budgetPending,propertyPending}=preview;
  const rows=results.yearlyData;
  const current=propertyHousehold(inputs);
  const existing=current.propertyDebt ?? {properties:[],debts:[]};
  const [draft,edit]=useState({kind:travel?'travel':'expense',year:selectedYear ?? rows[0].year,month:1,amount:'',replace:false});
  const [editingProperty,showProperty]=useState(false);
  const [trial,setTrial]=useState(null);
  const [error,setError]=useState('');
  const answer=useRef(null);
  const {kind,property}=draft;
  const trip=kind==='travel';
  const purchase=kind==='property';
  const period=travelPeriod(inputs,results);
  const inactive=trip && current.lifestyleBudget && !current.lifestyleBudget.enabled;
  const canApply=!inactive && !(trip && budgetPending) && !(purchase && propertyPending);
  const changed=changes=>{
    edit({...draft,...changes});
    setTrial(null);
    setError('');
  };
  const run=next=>{
    try {
      setTrial(eventPreview(inputs,results,{...next,amount:Number(next.amount)}));
      setError('');
    } catch(err) {setTrial(null);setError(err.message);}
    requestAnimationFrame(()=>answer.current?.focus());
  };
  const showConflict=!purchase && !trip && existingCost(current);
  return <ToolDialog title={travel?'Preview extra travel':'Preview an event'} onClose={onClose}>
    <div className="event-preview">
      <form onSubmit={event=>{event.preventDefault();run(draft);}}>
        {!travel && <label>What would you like to try?
          <select value={kind} onChange={event=>changed({kind:event.target.value,amount:'',replace:false})}>
            {Object.entries(kinds).map(([key,label])=><option key={key} value={key}>{label}</option>)}
          </select>
        </label>}
        {trip ? <>
          <p>First ten projected retirement years, or through the end of this plan. The last year counts.</p>
          <p><strong>{yearSpan(period.first,period.last,inputs)}</strong>
            {period.last<rows.at(-1).year && <>. Extra travel stops in {yearInText(period.last+1,inputs)}.</>}</p>
          {current.lifestyleBudget?.enabled
            ? <p>This adds to existing travel. Spending phases still apply. {current.lifestyleBudget.level==='essential' && 'Your plan uses essentials only, so this travel is protected from automatic cuts.'}</p>
            : <p>We’ll keep your previous annual budget as one category and add Travel. Both amounts can be reduced by your spending rule.</p>}
          {inactive && <p role="alert" className="notice" data-level="problem">You still have an older category list. Save a copy to try travel without replacing the list in this plan.</p>}
          {budgetPending && <p role="alert" className="notice" data-level="problem">This uses the applied budget. Apply or discard your draft in Spending before adding travel to the current plan.</p>}
        </> : purchase ? <p>Include a new purchase, loan, annual bills and optional sale. Existing properties and debts stay in your plan.</p> : <>
          <div className="event-fields">
            <label>Year<select value={draft.year} onChange={event=>changed({year:Number(event.target.value)})}>
              {rows.map(row=><option key={row.year} value={row.year}>{yearLabel(row.year,row)}</option>)}
            </select></label>
            <label>Month<select value={draft.month} onChange={event=>changed({month:Number(event.target.value)})}>
              {months.map((name,index)=><option key={name} value={index+1}>{name}</option>)}
            </select></label>
          </div>
          {kind==='gift' && <p>The gift counts as a one-time cost. This preview does not estimate gift taxes.</p>}
          {showConflict && <label className="notice" data-level="warning">
            <input type="checkbox" required checked={draft.replace} onChange={event=>changed({replace:event.target.checked})}/>
            Replace the existing one-time cost {current.expenseAmount!=null && 'of '+money(current.expenseAmount)+' '}
            {current.expenseYear!=null && 'in '+months[(current.expenseMonth ?? 1)-1]+' '+yearInText(current.expenseYear,inputs)+' '}
            in this preview. The plan allows one such cost.
          </label>}
        </>}
        {!purchase && <label>{trip?'Extra travel per month in today’s dollars ($)':kinds[kind]+' in that year’s dollars ($)'}
          <input type="number" required step={trip?0.01:1} min={trip?0.01:1} max={trip?1e10:1e12} value={draft.amount}
            onChange={event=>changed({amount:event.target.value})}/>
        </label>}
        <div className="event-actions">
          {purchase ? <button type="button" className={trial?'':'primary-action'} onClick={()=>showProperty(true)}>
            {property?'Edit property details':'Enter property details'}</button> :
            !trial && <button type="submit" className="primary-action">Preview effect</button>}
          {!trial && <button className="text-action" type="button" onClick={onClose}>Cancel</button>}
        </div>
      </form>
      <div ref={answer} tabIndex={-1}>
        {error && <p role="alert" className="notice" data-level="problem">{error}</p>}
        {trial && <PreviewResult {...{trial,draft,inputs,results,real,propertyPending,canApply}}/>}
      </div>
      {trial && <div className="event-actions event-use">
        {canApply && <button className="primary-action" onClick={()=>onUse(trial,kind,false)}>Apply to current plan</button>}
        {purchase && propertyPending && <button className="primary-action" onClick={()=>{onClose();preview.onPropertyDraft();}}>Review property draft</button>}
        <button className="text-action" onClick={()=>onUse(trial,kind,true)}>Save a copy</button>
        <button className="text-action" onClick={onClose}>Cancel</button>
      </div>}
    </div>
    {editingProperty && createPortal(<EntryDialog list="properties" index={existing.properties.length}
      data={existing} first={rows[0].year} last={rows.at(-1).year} plan={inputs}
      initialPurchase={property ?? {startYear:draft.year}} onClose={()=>showProperty(false)}
      onAccept={data=>{
        const next={...draft,property:data.properties.at(-1)};
        edit(next);
        showProperty(false);
        run(next);
      }}/>,document.body)}
  </ToolDialog>;
}

export function EventPreviewButton({preview,travel=false}) {
  const {inputs,results,onApply,onSave,onSelectYear}=preview;
  const [source,open]=useState(null);
  const [message,announce]=useState(null);
  if (!results.summary.calculationValid || !results.yearlyData.length || !hasRetirementSpending(inputs,results)) return null;
  function usePreview(trial,kind,copy) {
    open(null);
    if (copy) onSave(trial.plan,kinds[kind]+', '+trial.first,preview.propertyPending?'eventWithoutDraft':'alternative');
    else {
      onApply(trial.plan);
      onSelectYear?.(trial.first);
      announce({plan:trial.plan,text:kinds[kind]+' applied to your current plan.'});
    }
  }
  return <div className="event-launch print:hidden">
    <button className="text-action" type="button" aria-haspopup="dialog" onClick={()=>{announce(null);open(inputs);}}>
      {travel?'Preview extra travel':'Preview a cost, gift, property or travel'}
    </button>
    {message?.plan===inputs && <span role="status">{message.text}</span>}
    {source===inputs && createPortal(<EventDialog {...{preview,travel}} onClose={()=>open(null)} onUse={usePreview}/>,document.body)}
  </div>;
}

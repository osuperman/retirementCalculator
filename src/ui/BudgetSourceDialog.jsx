import { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { getDisplayInputs, updatePerson } from '../finance/engine.js';
import { propertyDebtPlan } from '../finance/propertyDebt.js';
import { inputError } from '../finance/inputValidation.js';
import { HsaPayments, HsaPaymentsHelp, MarketplaceAssistance } from '../FinancialDetails.jsx';
import { ToolDialog } from './PlannerTools.jsx';
import { CalendarCategories } from './RetirementBudget.jsx';
import { annualBudget } from './budgetDraft.js';
import { AnnualExpenses } from './AnnualExpenses.jsx';
import { CostFields } from './CashFlowPanel.jsx';
import { costGroup } from './costFields.js';
import { HealthcareCosts, MedicareStart } from './RetirementHealthcare.jsx';
import { EntryDialog } from './PropertyDebt.jsx';
import { personName } from './sectionSummaries.js';
import { confirmedZeroSpending } from './planStories.js';
import { dollars } from './moneyFormat.js';
import './BudgetSourceDialog.css';

// Keep changes local until Apply, including the individual salary and explicit zero flags.
export function BudgetSourceDialog({request,inputs,onApply,onCancel,NumberInput,...timing}) {
  const {WorkTiming,SocialSecurityTiming}=timing;
  const {source,context}=request;
  const {tab,field,index=0,owner}=source;
  const [draft,setDraft]=useState(inputs);
  const plan=useMemo(()=>getDisplayInputs(inputs),[inputs]);
  const couple=inputs.mode==='couple';
  const shared=couple ? draft.couple.shared : draft;
  const [raw,setRaw]=useState(()=>plan.baseExpenses || confirmedZeroSpending(plan)?String(plan.baseExpenses):'');
  const [confirmed,setConfirmed]=useState(confirmedZeroSpending(plan));
  const [error,setError]=useState('');
  const group=useRef(null);
  const annual=tab==='lifestyle' && !plan.lifestyleBudget?.enabled;
  const categories=tab==='lifestyle' && !annual;
  const returnTo=context?.label;
  const action=returnTo ? 'Apply and return to '+returnTo : 'Apply annual amount';
  const change=(role,key)=>value=>{
    setError('');
    setDraft(previous=>{
      if (!couple) return updatePerson(previous,{[key]:value});
      const person=previous.couple[role];
      const next=role==='shared'?{...person,[key]:value}:updatePerson(person,{[key]:value},previous.couple.shared.projectionStartYear);
      return {...previous,couple:{...previous.couple,[role]:next}};
    });
  };
  const household=key=>change('shared',key);
  const apply=next=>{
    const issue=inputError(next);
    if (issue) {
      setError(issue);
      const root=group.current;
      const invalid=root?.querySelector('input:invalid, [aria-invalid="true"]');
      (invalid ?? root?.querySelector('input'))?.focus();
      return;
    }
    onApply(next);
  };
  useLayoutEffect(()=>{
    const root=group.current;
    if (!root) return;
    const row=field==='phases'?'.rb-phase':'.rb-category';
    const target=categories
      ? root.querySelector(row)?.querySelector(field==='phases'?'input[data-budget-field="percent"]':
        plan.lifestyleBudget.items[index]?.essential===0?'input[data-budget-field="extra"]':'input[data-budget-field="essential"]')
      : root.querySelectorAll('[data-cost-field="'+field+'"] input, [data-review-field="'+field+'"] input')[index] ||
        root.querySelectorAll('input')[index];
    const control=target ?? root.querySelector('input,select');
    if (!control) return;
    for(let el=control.parentElement;el && el!==root;el=el.parentElement) if (el.tagName==='DETAILS') el.open=true;
    control.focus({preventScroll:true});
    control.scrollIntoView({block:'nearest'});
  },[field,index,categories,plan.lifestyleBudget]);

  if ((tab==='property'||tab==='debts') && source.index!=null) {
    return <EntryDialog list={tab==='property'?'properties':'debts'} index={index} plan={inputs}
      first={plan.projectionStartYear} last={plan.projectionStartYear+plan.planThroughAge-plan.currentAge}
      data={shared.propertyDebt} onClose={onCancel} returnTo={returnTo}
      onAccept={next=>onApply(propertyDebtPlan(inputs,next))}/>;
  }

  function income(role) {
    const person=couple?draft.couple[role]:draft;
    const update=key=>change(role,key);
    const show=key=>!field || field===key;
    return <fieldset key={role}>
      {couple && <legend>{personName(inputs,role)}</legend>}
      {show('salaryIncome') && <>
        <NumberInput label="Yearly salary before tax" prefix="$" min={0} step="any" nullable
          value={person.salaryConfirmed || person.salaryIncome>0?person.salaryIncome:null} onChange={update('salaryIncome')}/>
        <WorkTiming person={person} change={update}/>
      </>}
      {show('partTimeIncome') && <>
        <NumberInput label="Part-time pay per year after you retire" prefix="$" min={0} step="any" value={person.partTimeIncome} onChange={update('partTimeIncome')}/>
        <NumberInput label="Years of part-time work" min={0} value={person.partTimeYears} onChange={update('partTimeYears')}/>
      </>}
      {show('ssIncome') && <>
        <NumberInput label="Yearly Social Security at full retirement age" prefix="$" min={0} step="any" value={person.ssIncome} onChange={update('ssIncome')}/>
        <SocialSecurityTiming person={person} start={shared.projectionStartYear} onChange={update('ssAge')}/>
      </>}
      {show('pensionIncome') && <>
        <NumberInput label="Pension per year" prefix="$" min={0} step="any" value={person.pensionIncome} onChange={update('pensionIncome')}/>
        <NumberInput label="Age your pension starts" min={0} value={person.pensionStartAge} onChange={update('pensionStartAge')}/>
      </>}
    </fieldset>;
  }

  const people=!couple?['individual']:owner && owner!=='shared'?[owner]:['primary','spouse'];
  const updateAnnual=event=>{
    setRaw(event.target.value);
    setConfirmed(false);
    setError('');
  };
  const submit=()=>{
    if (annual) {
      const next=annualBudget(inputs,raw===''?null:Number(raw));
      if (!next || (Number(raw)===0 && !confirmed)) {
        setError(!next?'Enter a yearly amount of $0 or more.':'Confirm $0 if you expect no everyday retirement costs.');
        group.current.querySelector(!next?'input':'input[type=checkbox]')?.focus();
        return;
      }
      apply(next);
    } else apply(draft);
  };
  return <ToolDialog form title={source.label} onClose={onCancel}>
    <div className="budget-source" ref={group}>
      {returnTo && <p className="source-origin">{returnTo}. Changes affect all dates covered by this entry.</p>}
      {annual ? <>
        <label>Everyday retirement costs per year ($)
          <input type="number" inputMode="decimal" step="any" min="0" required value={raw} onChange={updateAnnual}
            aria-invalid={!!error} aria-describedby="annual-entry-note" onKeyDown={e=>{if(e.key==='Enter') submit();}}/>
        </label>
        <p id="annual-entry-note">Use today’s prices. Leave out healthcare, taxes and costs entered separately.</p>
        {raw!=='' && Number(raw)>=0 && <p><strong>{dollars.format(Number(raw)/12)} a month</strong>, full-year average</p>}
        {raw!=='' && Number(raw)===0 && <label><input type="checkbox" checked={confirmed} onChange={e=>{setConfirmed(e.target.checked);setError('');}}/> I expect $0 in everyday retirement costs.</label>}
      </> : categories ? <CalendarCategories {...{inputs,plan,returnTo,onCancel,source}} onApply={apply}/> :
        tab==='budget' ? <CostFields fields={costGroup(field)} inputs={draft} update={household}/> :
        tab==='debts' ? <NumberInput label="Combined credit card balance" prefix="$" min={0} step="any" value={shared.creditCardDebt} onChange={household('creditCardDebt')}/> :
        source.page==='income' ? people.map(income) :
        field==='workingExpenses'||field==='survivorBaseExpenses' ?
          <AnnualExpenses inputs={draft} field={field} onApply={setDraft}/> :
        field==='acaAnnualPremium' ? <MarketplaceAssistance household={couple} values={shared} onChange={household}/> :
        people.map(role=>{
          const props={inputs:draft,person:couple?draft.couple[role]:draft,change:key=>change(role,key),owner:role,NumberInput};
          return <Fragment key={role}><HealthcareCosts {...props}/><MedicareStart {...props}/>
            <h4>Paying bills from a health savings account (HSA)</h4><HsaPaymentsHelp/><HsaPayments values={props.person} onChange={props.change} owner={role}/></Fragment>;
        })}
      {error && <p role="alert" className="notice" data-level="problem">{error}</p>}
      {!categories && <div className="source-actions">
        <button type="button" className="secondary-action" onClick={onCancel}>Cancel</button>
        <button type="button" className="primary-action" onClick={submit}>{action}</button>
      </div>}
    </div>
  </ToolDialog>;
}

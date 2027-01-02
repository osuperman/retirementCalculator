import {useId,useRef,useState} from 'react';
import {balanceRows,hasSeparateCards,previewBalances,reviewBalances,separateCardNote} from './balanceReview.js';
import {confirmAction} from './confirmAction.js';
import {hasRetirementSpending} from './planStories.js';
import {localDate,validBalance} from './trackingStore.js';
import {money,projectionFigures,saveBalance} from './trackingModel.js';
import {yearLabel} from './yearLabels.js';
import {Dialog} from './Dialog.jsx';
import {SectionRow} from './SectionRow.jsx';
import './BalanceReview.css';

const format=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const signed=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',signDisplay:'exceptZero'});
const asMoney=value=>value==null?'—':format.format(value);
const asChange=value=>value==null?'—':signed.format(value);
const openingYear=inputs=>inputs.mode==='couple'?inputs.couple.shared.projectionStartYear:inputs.projectionStartYear;

function Preview({inputs,results,preview,onSave,onApply,cancel}) {
  const first=openingYear(inputs);
  const last=preview.results.yearlyData.at(-1).year;
  const current=projectionFigures(results,inputs);
  const next=projectionFigures(preview.results,preview.inputs);
  function gap(projection) {
    if (!projection) return 'Unavailable';
    return projection.gap==null?'None through '+yearLabel(last,inputs):yearLabel(projection.gap,inputs);
  }
  const inherited=preview.inherited?' For inherited holdings, this adjusts the original amount to keep your share percentage. A zero excludes that holding.':'';
  return <section className="br-preview" aria-label="Updated projection preview">
    <h4>Preview: Starting balances on January 1, {yearLabel(first,inputs)}</h4>
    <p>This tests the new amounts at the start of your plan. The review date doesn’t move your projection forward. Review tax basis, withdrawal rules and reserves separately.{inherited}</p>
    {preview.basisWarning && <p className="notice" data-level="warning">{preview.basisWarning}</p>}
    <div className="br-comparison">
      <div><b>Future dollars</b><b>Current plan</b><b>Preview</b></div>
      <div><span>Starting portfolio value</span><span>{asMoney(current?.opening)}</span><span>{asMoney(next.opening)}</span></div>
      <div><span>End of {yearLabel(last,inputs)}</span><span>{money(current?.years.at(-1)?.total)}</span><span>{money(next.years.at(-1).total)}</span></div>
      <div><span>First shortfall</span><span>{gap(current)}</span><span>{gap(next)}</span></div>
    </div>
    {preview.changed ? <>
      <p>Applying changes your current plan. Save it separately to keep those changes. A copy keeps the original plan and its history separate.</p>
      <div className="track-buttons">
        <button type="button" className="primary-action" onClick={()=>onSave(preview.inputs,'Updated balances, '+preview.date)}>Save a copy</button>
        <button className="text-action" type="button" onClick={()=>onApply(preview.inputs,inherited+(preview.basisWarning?' '+preview.basisWarning:''))}>Apply to current plan</button>
        <button className="text-action" type="button" onClick={cancel}>Cancel preview</button>
      </div>
    </> : <><p>These amounts match your opening balances. Your projection stays the same.</p>
      <button className="text-action" type="button" onClick={cancel}>Cancel preview</button></>}
  </section>;
}

function ReviewForm({inventory,inputs,results,onSave,onApply,update,balances,temporary}) {
  const uid=useId();
  const dateInput=useRef(null);
  const fields=useRef([]);
  const previewButton=useRef(null);
  const output=useRef(null);
  const [open,setOpen]=useState(false);
  const [date,setDate]=useState(localDate);
  const [values,setValues]=useState([]);
  const [preview,setPreview]=useState(null);
  const [error,warn]=useState('');
  const [status,setStatus]=useState('');
  const [attempted,setAttempted]=useState(false);
  const prior=balances.find(row=>row.date<date && row.accounts);
  const review=reviewBalances(inventory,values,prior);
  const duplicate=balances.some(row=>row.date===date);
  const separateCards=hasSeparateCards(inputs);
  const invalidDate=!validBalance({date,amount:0,note:''}) || date>localDate();
  const missing=review.rows.filter(row=>row.error).length;
  const openPreview=preview?.source===inputs;
  function clearFeedback(){
    setPreview(null);
    warn('');
    setStatus('');
  }
  function focus(node) {
    if (!node) return;
    node.focus({preventScroll:true});
    node.scrollIntoView({block:'center',behavior:'instant'});
  }
  function cancelPreview(){
    setPreview(null);
    focus(previewButton.current);
  }
  function startOver(){
    clearFeedback();
    setValues([]);
    setAttempted(false);
    setDate(localDate());
    focus(dateInput.current);
  }
  // The name prompt and its confirmation belong to the page behind this window.
  function saveCopy(next,name) {
    setOpen(false);
    onSave(next,name);
  }
  async function apply(next,inherited) {
    if (!await confirmAction('Replace the opening balances on January 1, '+yearLabel(openingYear(inputs),inputs)+' with the amounts from '+date+'?'+inherited+' Your saved plan and history will stay as they are.','Apply balances')) return;
    setOpen(false);
    onApply(next,date);
    clearFeedback();
  }
  function act(record) {
    warn('');
    setStatus('');
    setAttempted(true);
    if (invalidDate || (record && duplicate)) return focus(dateInput.current);
    if (missing) return focus(fields.current[review.rows.findIndex(r=>r.error)]);
    if (review.amount==null) return warn('The total is too large. Check the balances you entered.');
    try {
      if (record) {
        const next=saveBalance(balances,{date,amount:review.amount,accounts:review.accounts,separateCards,note:''});
        if (update({balances:next},'')) {
          setStatus('Recorded '+asMoney(review.amount)+' on '+date+'. Your plan hasn’t changed.'+
            (temporary?' Save your plan to keep this entry.':''));
        } else warn('The balances weren’t recorded. Close this window and check the message at the top of Plan history.');
      } else {
        if (!hasRetirementSpending(inputs,results)) throw Error('Enter your retirement spending or confirm $0 in Spending before previewing.');
        const changed=review.rows.filter(r=>r.amount!==r.opening);
        setPreview({...previewBalances(inputs,review),date,source:inputs,changed:changed.length>0,
          inherited:changed.some(r=>r.field==='inheritances')});
      }
      requestAnimationFrame(()=>focus(output.current));
    } catch(err) { warn(err.message); }
  }
  const entered=values.filter(value=>value?.trim()).length;
  const last=balances.find(row=>row.accounts);
  return <div className="fold">
    <SectionRow as="button" type="button" aria-haspopup="dialog" title="Update balances manually" onClick={()=>setOpen(true)}
      value={entered && !duplicate ? entered+' of '+inventory.length+' balances entered' : last ? 'Last recorded '+last.date : 'None recorded'}/>
    {open && <Dialog className="br-dialog" title="Update balances manually" onClose={()=>setOpen(false)}>
      <div className="br-form">
        <div className="track-row">
          <label>Review date<input ref={dateInput} type="date" max={localDate()} value={date}
            aria-invalid={invalidDate} aria-describedby={uid+'-date'}
            onChange={e=>{clearFeedback();setDate(e.target.value);}}/></label>
          <button className="text-action" type="button" onClick={()=>{
            clearFeedback();
            setValues(review.rows.map((r,i)=>values[i]?.trim()?values[i]:String(r.previous)));
          }}>Fill blanks with previous balances</button>
        </div>
        <p id={uid+'-date'} className={invalidDate || duplicate?'notice':undefined} data-level="warning">
          {invalidDate?'Enter a valid review date through today.':duplicate?'This date already has a balance. Choose another date to record a new entry. You can still preview these amounts.':
            'Enter each balance on the review date, including 0 for an empty account.'}
        </p>
        <p>Previous balances come from {review.priorDate?'your review on '+review.priorDate:'the plan’s opening amounts on January 1, '+yearLabel(openingYear(inputs),inputs)}. Changes include deposits and withdrawals.</p>
        {inventory.some(r=>r.field==='inheritances') && <p>For inherited accounts, enter only your share. This review includes holdings already in the plan at the start.</p>}
        {separateCards ? <p>{separateCardNote}</p> : !inventory.some(r=>r.debt) &&
          <p>Your plan has no combined credit card debt. To include a new combined balance, update the debt in your plan first.</p>}
        <div className="br-row br-heading" aria-hidden="true"><span>Account</span><span>Previous</span><span>New balance ($)</span><span>Change</span></div>
        {review.rows.map((row,i)=>{
          const issue=row.error && (attempted || values[i]!==undefined);
          return <div className="br-row" key={row.id}>
            <label htmlFor={uid+i}>{row.label}{row.debt && <small>Enter the amount owed. It reduces the total.</small>}</label>
            <span><small>Previous</small>{asMoney(row.previous)}</span>
            <div>
              <small>New balance ($)</small>
              <input id={uid+i} ref={node=>{fields.current[i]=node;}} inputMode="decimal" placeholder="Enter amount"
                aria-label={'New balance ($): '+row.label} value={values[i]??''} maxLength={28}
                aria-invalid={!!issue} aria-describedby={issue?uid+i+'-error':undefined}
                onChange={e=>{
                  const copy=values.slice();
                  copy[i]=e.target.value;
                  clearFeedback();
                  setValues(copy);
                }}/>
              {issue && <span className="br-issue" id={uid+i+'-error'}>{row.error}</span>}
            </div>
            <span><small>Change</small>{asChange(row.change)}</span>
          </div>;
        })}
        <div className="br-row br-total">
          <strong>Portfolio value{inventory.some(r=>r.debt)?' after card debt':''}</strong>
          <span><small>Previous</small>{asMoney(review.previous)}</span>
          <strong><small>New total</small>{asMoney(review.amount)}</strong>
          <span><small>Change</small>{asChange(review.change)}</span>
        </div>
        <p>{missing>0?missing+' '+(missing===1?'balance needs':'balances need')+' an entry. ':''}Recording keeps these account details in Plan history. Previewing tests new opening amounts. Neither changes your plan.</p>
        <div className="track-buttons">
          <button type="button" className="primary-action" onClick={()=>act(true)}>Record in Plan history</button>
          <button className="text-action" type="button" ref={previewButton} onClick={()=>act(false)}>Preview updated projection</button>
          <button className="text-action" type="button" onClick={startOver}>Discard entries</button>
        </div>
        <div ref={output} tabIndex={-1}>
          {status && <div role="status">{status}</div>}
          {error && <div role="alert" className="notice" data-level="problem">{error}</div>}
          {preview && !openPreview && <p className="notice" data-level="warning">Your plan changed. Preview these balances again.</p>}
          {openPreview && <Preview {...{inputs,results,preview}} onSave={saveCopy} onApply={apply} cancel={cancelPreview}/>}
        </div>
      </div>
    </Dialog>}
  </div>;
}

export function BalanceReview(props) {
  const [applied,setApplied]=useState(null);
  const confirmation=useRef(null);
  function apply(next,date) {
    props.onApply(next);
    setApplied(date);
    requestAnimationFrame(()=>{
      confirmation.current?.focus({preventScroll:true});
      confirmation.current?.scrollIntoView({block:'center'});
    });
  }
  let inventory,issue;
  try { inventory=balanceRows(props.inputs); }
  catch (err) { issue=err.message; }
  return <section className="track-section balance-review">
    {applied && <div role="status" ref={confirmation} tabIndex={-1}>Applied the {applied} balances to the current plan. Saving the plan is a separate step.</div>}
    {inventory?.length ? <ReviewForm key={JSON.stringify(inventory.map(r=>r.id))} {...props} onApply={apply} inventory={inventory}/> :
      <><h3>Update balances manually</h3><p>{issue || 'Add an opening balance or a named account to your plan first.'}</p>
        <button className="text-action" type="button" onClick={()=>props.onGo({tab:'accounts'})}>Open Accounts &amp; contributions</button></>}
  </section>;
}

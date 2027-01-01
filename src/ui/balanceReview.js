import {accountSum,typesFor} from '../finance/accountList.js';
import {entryConflict,inheritanceConflict,isCard} from '../finance/entryConflicts.js';
import {propertyHousehold} from '../finance/propertyDebt.js';
import {openingHoldings} from '../finance/inheritances.js';
import {inputError} from '../finance/inputValidation.js';
import {simulatePlan} from '../finance/engine.js';
import {statementTotal} from './trackingStore.js';

const cents=n=>Math.round(n*100);
const part=(inputs,owner)=>owner==='individual'?inputs:inputs.couple[owner];
export const hasSeparateCards=inputs=>!!propertyHousehold(inputs).propertyDebt?.debts.some(isCard);
export const separateCardNote='Cards listed individually in Your loans stay out of the portfolio total. The projection includes their payments separately.';

// Only opening holdings belong to this review. Upcoming inheritances, property,
// separate loans and balances in an inactive household do not belong in it.
export function balanceRows(inputs) {
  const joint=inputs.mode==='couple';
  const household=joint?'shared':'individual';
  const plan=part(inputs,household);
  const conflict=entryConflict(inputs);
  if (conflict?.label==='Review balances') throw Error(conflict.message);
  const duplicate=inheritanceConflict(plan);
  if (duplicate) throw Error(duplicate.message);
  const rows=[];
  function add(owner,field,type,name,amount,index=null,extra='') {
    const title=joint ? {shared:'Shared',primary:'Primary',spouse:'Spouse'}[owner] : '';
    const person=joint && owner!=='shared'?part(inputs,owner).name:'';
    const label=[title,person!==title?person:'',type,name,extra].filter(Boolean).join(', ');
    const id=JSON.stringify([owner,field,person,name,extra,field==='inheritances'?index:null]);
    rows.push({id,owner,field,index,label,opening:cents(amount)/100,debt:field==='creditCardDebt'});
  }
  for (const owner of joint?['shared','primary','spouse']:['individual']) {
    const source=part(inputs,owner);
    for (const {field,label} of typesFor(owner)) {
      const list=source.accountList?.[field];
      if (list?.length) {
        list.forEach(({name,institution,amount},i)=>add(owner,field,label,name,amount,i,institution));
      } else if (source[field]>0) {
        add(owner,field,label,field==='balanceInherited'?source.inheritedContractLabel:'',source[field]);
      }
    }
  }
  for (const e of openingHoldings(plan,plan.projectionStartYear)) {
    const personal=joint && e.kind==='retirement';
    const owner=personal?e.owner:household;
    const type=e.kind==='stocks'?'Inherited investments':'Inherited retirement account';
    add(owner,'inheritances',type,e.name,e.amount*e.share/100,plan.inheritances.indexOf(e),e.date+', '+e.share+'% share');
  }
  if (plan.creditCardDebt>0) add(household,'creditCardDebt','Credit card debt','',plan.creditCardDebt);
  return rows;
}

export function readAmount(value,blank='Enter a balance, including 0 for an empty account.') {
  const text=String(value??'').trim();
  if (!text) return {error:blank};
  const amount=Number(text.replace(/[$,]/g,''));
  if (!/^\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(text) ||
    !Number.isSafeInteger(cents(amount)) || cents(amount)/100!==amount)
    return {error:'Enter $0 or more with up to two decimal places.'};
  return {amount};
}

export function reviewBalances(inventory,values,prior) {
  const previousById=new Map(prior?.accounts?.map(row=>[row.id,row.amount]));
  const match=previousById.size===inventory.length && inventory.every(row=>previousById.has(row.id));
  const rows=inventory.map((row,i)=>{
    const previous=match?previousById.get(row.id):row.opening;
    const {amount,error}=readAmount(values[i]);
    return {...row,previous,amount,error,change:error?null:(cents(amount)-cents(previous))/100};
  });
  const previous=statementTotal(rows.map(row=>({...row,amount:row.previous})));
  const accounts=rows.map(({id,label,debt,amount})=>({id,label,debt,amount}));
  const amount=!rows.length || rows.some(r=>r.error)?null:statementTotal(accounts);
  return {rows,accounts,amount,previous,priorDate:match?prior?.date:null,
    change:amount==null || previous==null ? null : (cents(amount)-cents(previous))/100};
}

// The review date stays in the journal. Use a private copy of the
// opening positions and keep the chosen calendar and forecast intact.
export function previewBalances(inputs,review) {
  if (review.amount==null) throw Error('Check each balance before previewing.');
  const next=structuredClone(inputs);
  const implicitBasis=[];
  for (const {field,owner,index,amount,opening,label} of review.rows) {
    if (amount===opening) continue;
    const source=part(next,owner);
    if (field==='inheritances') {
      const event=(next.mode==='couple'?next.couple.shared:next).inheritances[index];
      if (amount===0) event.included=false;
      else {
        event.amount=amount*100/event.share;
        if (event.kind==='stocks' && event.basis==null) implicitBasis.push(label);
      }
    } else if (index!==null) {
      const list=source.accountList[field];
      list[index].amount=amount;
      source[field]=accountSum(list);
    } else source[field]=amount;
  }
  const issue=inputError(next);
  if (issue) throw Error(issue);
  const results=simulatePlan(next);
  if (!results.summary.calculationValid || !results.yearlyData.length ||
    results.yearlyData.some(r=>r.calculationValid===false || !Number.isFinite(r.total)))
    throw Error(results.summary.blockers?.[0]?.message || 'Check your plan details before previewing these balances.');
  if (cents(results.summary.currentTotal)!==cents(review.amount))
    throw Error('The opening amounts don’t match the new total. Check the account balances and inherited shares.');
  const basisWarning=implicitBasis.length
    ? 'The tax basis is blank for '+implicitBasis.join(', ')+'. The planner uses the new balance as the basis. This can change the projected gain and tax at sale. Review the basis in Inheritances & other changes.'
    : '';
  return {inputs:next,results,basisWarning};
}

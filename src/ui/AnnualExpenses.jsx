import {useRef} from 'react';
import {annualCategories,withAnnualCosts} from '../finance/spendingCategories.js';
import {fmtMoneyFull} from '../finance/engine.js';
import {moneyRole} from './moneyRoles.js';
import {NumericField} from './PlannerWorkspace.jsx';
import {confirmAction} from './confirmAction.js';

export function AnnualExpenses({inputs,field,onApply}) {
  const couple=inputs.mode==='couple';
  const plan=couple?inputs.couple.shared:inputs;
  const working=field==='workingExpenses';
  const entries=plan[field+'Items'];
  const categories=annualCategories(field);
  const available=categories.filter(name=>!Object.hasOwn(entries ?? {},name));
  const total=plan[field];
  const root=useRef(null);
  const apply=next=>onApply(withAnnualCosts(inputs,field,next));
  const clear=async()=>{
    if (total>0 && !await confirmAction('Remove the '+fmtMoneyFull(total)+' yearly estimate for '+(working?'your working years':'the surviving spouse')+'?', 'Remove estimate')) return;
    apply(null);
  };
  const add=name=>{
    apply({...entries,[name]:0});
    requestAnimationFrame(()=>root.current?.querySelectorAll('input')[Object.keys(entries ?? {}).length]?.focus());
  };
  const remove=name=>{
    const next={...entries};
    delete next[name];
    apply(Object.keys(next).length?next:null);
    requestAnimationFrame(()=>root.current?.querySelector('select')?.focus());
  };
  return <fieldset ref={root} className="space-y-3 my-3" data-review-field={field}>
    <legend className="font-semibold">{working?'Yearly costs before retirement':'Yearly everyday costs for the surviving spouse'}</legend>
    <p>{working
      ? 'Use today’s prices. These costs stop when '+(couple?'the first of you retires':'you retire')+'. We save any pay left after bills.'
      : 'After one of you dies, these amounts replace the household budget. We continue to count the surviving spouse’s healthcare separately.'}</p>
    {total!=null && entries && <p role="status"><strong><span data-money={moneyRole(total,'out')}>{fmtMoneyFull(total)}</span> a year</strong></p>}
    {total!=null && !entries && <label className="block">Annual estimate ($)
      <NumericField className="block w-full rounded-lg border p-2" min={0} step="any" value={total}
        onValue={value=>{
          if (value<0) return;
          const changed={...plan,[field]:value};
          onApply(couple?{...inputs,couple:{...inputs.couple,shared:changed}}:changed);
        }}/>
    </label>}
    {Object.entries(entries ?? {}).map(([name,value])=><div key={name} className="flex flex-wrap items-end gap-3">
      <label>{name} ($ per year)
        <NumericField emptyZero className="block w-full rounded-lg border p-2" min={0} step="any" value={value}
          onValue={cost=>{if (cost>=0 && cost<=1e10) apply({...entries,[name]:cost});}}/>
      </label>
      <button type="button" className="font-semibold underline" aria-label={'Remove '+name} onClick={()=>remove(name)}>Remove</button>
    </div>)}
    {(total==null || entries) && available.length>0 && <label className="block">
      {working?'Add an expense before retirement':'Add a survivor expense'}
      <select className="block max-w-full rounded-lg border p-2" value="" onChange={e=>add(e.target.value)}>
        <option value="" disabled>Choose a category</option>
        {available.map(name=><option key={name}>{name}</option>)}
      </select>
    </label>}
    {total==null ? <>
      <p>{working?'Without an estimate, we assume you spend your remaining pay.':'Without an estimate, we keep the household budget.'}</p>
      <button type="button" className="font-semibold underline" onClick={()=>apply({})}>Use $0 a year</button>
    </> : <button type="button" className="font-semibold underline" onClick={clear}>{working?'Use remaining pay':'Use the household budget'}</button>}
  </fieldset>;
}

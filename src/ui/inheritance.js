import { fmtMoneyFull, simulatePlan } from '../finance/engine.js';
import { decisionMetrics } from '../finance/decisionSearch.js';
import { yearLabel } from './yearLabels.js';

export const continuationChoices=[
  {value:'unknown',label:'Not sure'},
  {value:'bco',label:'Beneficiary Continuation Option (BCO)'},
  {value:'standard',label:'Other beneficiary arrangement'},
];

export function inheritancesFor(inputs,results,real=false) {
  if (results.summary.calculationValid===false) return [];
  const rows=results.yearlyData;
  const plan=inputs?.mode==='couple' && inputs.couple ? inputs.couple.shared : inputs;
  return rows.filter(row=>row.inheritanceReceived>0 || row.schedule?.bequests?.details.length).map(row=>{
    const factor=real ? (1+plan.inflation)**(row.year-rows[0].year) : 1;
    const amount=row.inheritanceReceived/factor;
    const parts=(row.schedule?.bequests?.details??[]).map(item=>
      item.date+' · '+(item.label===item.reason?'':item.label+' · ')+
      (item.reason==='Cash'?'':item.reason+' ')+fmtMoneyFull(item.amount/factor)+
      (item.destination==='cash'?' to cash':item.destination==='taxable'?' to your brokerage account':''));
    if (!parts.length) parts.push(fmtMoneyFull(amount)+' added to cash at the start of the year');
    return {year:row.year,date:yearLabel(row.year,row),amount,
      detail:parts.join(' • ')+' ('+(real?'today’s':'future')+' dollars)'};
  });
}

export function inheritanceFor(inputs,results,real=false) {
  return inheritancesFor(inputs,results,real)[0]??null;
}

// Keep a common event once, but name the plan when a test changes or removes it.
export function comparisonInheritances(plans,real=false) {
  const events=plans.flatMap(({plan,inputs,results})=>
    inheritancesFor(inputs,results,real).map(d=>({...d,plan})));
  const years=[...new Set(events.map(d=>d.year))].sort((a,b)=>a-b);
  return years.flatMap(year=>{
    const group=events.filter(d=>d.year===year);
    const [first]=group;
    return group.length===plans.length && group.every(d=>d.detail===first.detail && d.date===first.date && d.amount===first.amount)
      ? [{...first,plan:null}] : group;
  });
}

// Test whole ages independently. Eligibility changes can make the result
// non-monotonic, so do not binary search for a retirement date.
export function firstFundedRetirement(inputs,owner) {
  const person=owner==='individual'?inputs:inputs.couple[owner];
  if (person.retirementAge<=person.currentAge) return 'Already at the planned age';
  for (let age=person.currentAge; age<=person.retirementAge; age++) {
    const proposed={...person,retirementAge:age};
    const plan=owner==='individual'?proposed:{...inputs,couple:{...inputs.couple,[owner]:proposed}};
    const result=simulatePlan(plan);
    const metrics=decisionMetrics(plan,result);
    if (!metrics || !result.yearlyData.some(r=>r.spending>0)) return 'Check your plan details';
    if (metrics.meets) {
      const years=person.retirementAge-age;
      return 'Age '+age+' · '+(years?years+(years===1?' year':' years')+' earlier':'as planned');
    }
  }
  return 'No age tested covers all expenses';
}

import { fmtMoneyFull, getDisplayInputs, simulatePlan } from '../finance/engine.js';
import { scaledBudget } from '../finance/fundingStatus.js';
import { budgetAtAge, budgetError, budgetScale, setBudget } from '../finance/lifestyle.js';
import { carriedBudget, categoryName } from '../finance/spendingCategories.js';
import { propertyDebtPlan, propertyHousehold, propertyDebtYear } from '../finance/propertyDebt.js';
import { inputError } from '../finance/inputValidation.js';
import { confirmedZeroSpending, hasRetirementSpending } from './planStories.js';
import { stressedPlan } from './stressModel.js';

export function inPlan({levels,extras,only}) {
  return levels[extras!=null && !only ? 1 : 0];
}

// What the closed row on Summary shows.
export function everydayRow({inputs,results,spendingResult}) {
  const data=spendingLevels(inputs,results,spendingResult);
  if (!data) return {};
  const {annual}=inPlan(data);
  return {value:fmtMoneyFull(annual)+' a year',amount:annual,detail:'At today’s prices'};
}

export function spendingLevels(inputs, results, search) {
  if (!hasRetirementSpending(inputs,results)) return null;
  const plan=getDisplayInputs(inputs);
  const age=Math.max(plan.currentAge,plan.retirementAge);
  const year=plan.projectionStartYear+age-plan.currentAge;
  const budget=budgetAtAge(plan,age);
  const current=budget?.amount ?? plan.baseExpenses;
  const levels=[];
  function add(label,annual) {
    levels.push({label,annual,monthly:annual/12});
  }
  if (budget) {
    const only=plan.lifestyleBudget.level==='essential';
    add('Essentials'+(only?' (current)':''),budget.essential);
    add('Desired'+(only?'':' (current)'),budget.desired);
  } else add(confirmedZeroSpending(plan)?'Confirmed budget':'Current budget',current);
  const tested=results.summary.calculationValid && Number.isFinite(search?.amount);
  if (tested) {
    const trial={...plan,...scaledBudget(plan,search.amount)};
    add('Tested budget',budgetAtAge(trial,age)?.amount ?? trial.baseExpenses);
  }
  return {year,levels,tested,phase:budget?.phase,only:plan.lifestyleBudget?.level==='essential' && !!budget,
    extras:budget ? budget.desired-budget.essential : null};
}

// Apply a second amount only inside the selected interval. Split overlapping
// Travel rows at both boundaries so earlier and later trips survive intact.
function addTravel(items, from, to, monthly, protectedCost) {
  const other=[];
  const overlap=[];
  for (const item of items) {
    if (categoryName(item.label)!=='Travel' || (item.from ?? 0)>to || (item.to ?? 150)<from) other.push(item);
    else overlap.push(item);
  }
  const extra=(first,last,item={label:'Travel',essential:0,desired:0})=>({
    ...item,from:first,to:last,essential:item.essential+(protectedCost?monthly:0),desired:item.desired+monthly,
  });
  let cursor=from;
  for (const item of overlap.sort((a,b)=>(a.from ?? 0)-(b.from ?? 0))) {
    const first=Math.max(item.from ?? 0,from);
    const last=Math.min(item.to ?? 150,to);
    if ((item.from ?? 0)<from) other.push({...item,to:from-1});
    if (cursor<first) other.push(extra(cursor,first-1));
    other.push(extra(first,last,item));
    if ((item.to ?? 150)>to) other.push({...item,from:to+1});
    cursor=last+1;
  }
  if (cursor<=to) other.push(extra(cursor,to));
  return other;
}

export function travelPeriod(inputs,results) {
  const plan=getDisplayInputs(inputs);
  const from=Math.max(plan.currentAge,plan.retirementAge);
  const first=plan.projectionStartYear+from-plan.currentAge;
  const last=Math.min(first+9,results.yearlyData.at(-1).year);
  return {from,to:from+last-first,first,last};
}

function travelPlan(inputs,results,monthly) {
  if (!Number.isFinite(monthly) || monthly<=0 || monthly>1e10) throw Error('Enter a positive monthly travel amount.');
  const plan=getDisplayInputs(inputs);
  const {from,to}=travelPeriod(inputs,results);
  if (to<from) throw Error('There are no retirement years in this projection. Review the dates in Basics.');
  const saved=plan.lifestyleBudget;
  const scale=budgetScale(plan);
  // A simple annual amount has no protected floor. Keep it subject to
  // spending cuts and keep the original amount available in Spending.
  const budget=saved?.enabled ? saved : {enabled:true,level:'desired',simpleAnnual:plan.baseExpenses,phases:[],items:
    plan.baseExpenses>0 ? [{label:carriedBudget,essential:0,desired:plan.baseExpenses/12}] : []};
  const items=budget.items.map(row=>({...row,essential:row.essential*scale,desired:row.desired*scale}));
  const next={...budget,items:addTravel(items,from,to,monthly,budget.level==='essential')};
  const error=budgetError(next);
  if (error) throw Error(error);
  return setBudget(inputs,next);
}

export const existingCost=plan=>plan.expenseAmount>0 || plan.expenseYear!=null;

export function eventPreview(inputs,results,{kind,year,month,amount,property,replace}) {
  if (!results.summary.calculationValid || !results.yearlyData.length || !hasRetirementSpending(inputs,results))
    throw Error('Review everyday spending and plan alerts before testing a change.');
  const current=propertyHousehold(inputs);
  let plan,first,last,propertyCosts;
  if (kind==='travel') {
    plan=travelPlan(inputs,results,amount);
    ({first,last}=travelPeriod(inputs,results));
  } else if (kind==='property') {
    const existing=current.propertyDebt ?? {properties:[],debts:[]};
    first=property.startYear;
    plan=propertyDebtPlan(inputs,{...existing,properties:[...existing.properties,property]});
  } else {
    if (existingCost(current) && !replace) throw Error('Choose whether to replace the existing one-time cost in this preview.');
    if (!Number.isInteger(month) || month<1 || month>12) throw Error('Choose the month of the one-time cost.');
    if (year===current.expenseYear && month===(current.expenseMonth ?? 1) && amount===current.expenseAmount)
      throw Error('This cost is already in the plan. Choose a different date or amount to try a change.');
    first=year;
    plan=stressedPlan(inputs,['expense'],{expenseYear:year,expenseAmount:amount});
    // stressedPlan supplies a fresh shared record even for a couple.
    propertyHousehold(plan).expenseMonth=month;
  }
  const error=inputError(plan);
  if (error) throw Error(error);
  const projection=simulatePlan(plan);
  const row=projection.yearlyData.find(r=>r.year===first);
  if (!projection.summary.calculationValid || !row)
    throw Error('Check the event date and your plan details. We couldn’t include this change in the projection.');
  if (kind==='property') {
    const isolated=propertyDebtPlan(inputs,{properties:[property],debts:[]});
    propertyCosts=propertyDebtYear(isolated,first,row.schedule?.monthsAlive);
  } else if (kind==='travel') {
    const start=first;
    first=projection.yearlyData.find((r,i)=>r.year>=start && r.year<=last &&
      r.spending!==results.yearlyData[i].spending)?.year;
    if (!first) throw Error('Travel didn’t change projected spending. Check your phases, survivor budget and retirement dates, or try a larger amount.');
  } else {
    if (row.schedule?.oneTime!==amount) throw Error('Choose a month covered by your plan.');
    const removed=results.yearlyData.find(r=>r.schedule?.oneTime>0);
    if (removed) first=Math.min(removed.year,year);
  }
  return {plan,projection,first,last,propertyCosts};
}

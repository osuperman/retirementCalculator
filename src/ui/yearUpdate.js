import {simulatePlan,updatePerson} from '../finance/engine.js';
import {pendingInheritance} from '../finance/inheritances.js';
import {inputError} from '../finance/inputValidation.js';
import {loanTimeline} from '../finance/loanSchedule.js';
import {mortgageYear,propertyHousehold} from '../finance/propertyDebt.js';
import {previewBalances} from './balanceReview.js';
import {money} from './trackingModel.js';

const cents=n=>Math.round(n*100)/100;
const payments=n=>n+(n===1?' payment':' payments')+' left';
const owed=(balance,months)=>balance>0 ? money(balance)+' owed, '+payments(months) : 'Paid off';
export const planPeople=inputs=>inputs.mode==='couple'?['primary','spouse']:['individual'];
const personIn=(inputs,owner)=>owner==='individual'?inputs:inputs.couple[owner];

// Month counts on a loan run from its first payment. Shift each one past the
// payments already made, and keep the regular payment when extra money has
// brought the balance below the lender's schedule.
function shiftLoan(loan,passed,balance,extraPaid) {
  const next={...loan,startYear:null,balance:cents(balance),months:loan.months-passed};
  for (const key of ['defer','interestOnly','drawMonths','payoff','forgive','exitMonth'])
    if (next[key]!=null) next[key]=next[key]>passed ? next[key]-passed : null;
  if (loan.draw && !next.drawMonths) next.draw=null;
  if (loan.changeMonth) {
    if (loan.changeMonth>passed+1) next.changeMonth=loan.changeMonth-passed;
    else Object.assign(next,{apr:loan.newRate,changeMonth:null,newRate:null});
  }
  if (loan.incomeShare) next.income=cents(loan.income*(1+(loan.incomeGrowth||0))**Math.floor(passed/12));
  else if (extraPaid && !loan.payment) next.payment=cents(mortgageYear(loan.balance,loan.apr,loan.months,0,1).payment);
  return next;
}

const matches=(before,after)=>before.length===after.length &&
  before.every((month,i)=>Math.abs(month.payment-after[i].payment)<1);

function moveLoans(data,start,year) {
  const months=(year-start)*12;
  const before=loanTimeline(data,start);
  const passed=before.map(row=>months-row.offset);
  const rest=before.map((row,i)=>passed[i]>0 ? row.months.slice(passed[i]) : row.months);
  const settleMonth=data.settleMonth>months ? data.settleMonth-months : null;
  const shared={...data,...(data.settleMonth!=null && {settleMonth})};
  const loans=data.debts.map((loan,i)=>{
    if (passed[i]<=0) return loan;
    const balance=before[i].months[passed[i]-1]?.remaining ?? 0;
    return balance>0 && loan.months>passed[i]
      ? shiftLoan(loan,passed[i],balance,loan.extra>0 || loan.minimum>0 || data.budget>0) : null;
  });
  const schedules=list=>{
    const rows=loanTimeline({...shared,debts:list.filter(Boolean)},year);
    return list.map(loan=>loan ? rows.find(row=>row.loan===loan).months : []);
  };
  // A few loans change in ways a new balance can't describe. The planner can
  // continue those from their original first year.
  if (!data.budget) schedules(loans).forEach((after,i)=>{
    if (loans[i] && data.debts[i].kind!=='401(k) loan' && !matches(rest[i],after))
      loans[i]={...data.debts[i],startYear:data.debts[i].startYear ?? start};
  });
  const check=schedules(loans).flatMap((after,i)=>matches(rest[i],after) ? [] : [data.debts[i].name]);
  return {data:{...shared,debts:loans.filter(Boolean)},check,
    moved:data.debts.flatMap((loan,i)=>passed[i]<=0 ? [] : [{name:loan.name,
      value:!loans[i] ? 'Paid off' : owed(before[i].months[passed[i]-1].remaining,loan.months-passed[i])}])};
}

// Move the first year and the ages together. Most entries follow an age or a
// calendar year. These few count from the first year, so they move as well.
export function moveToYear(inputs,year,ages={}) {
  const plan=propertyHousehold(inputs);
  const start=plan.projectionStartYear;
  const years=year-start;
  const shared={...plan,projectionStartYear:year};
  const moved=[];
  let check=[];
  if (plan.mortgageBalance>0 && plan.mortgageMonths>0 && !(plan.saleYear>0 && plan.saleYear<year)) {
    shared.mortgageBalance=cents(mortgageYear(plan.mortgageBalance,plan.mortgageApr || 0,plan.mortgageMonths,0,years*12).remaining);
    shared.mortgageMonths=Math.max(0,plan.mortgageMonths-years*12);
    moved.push({name:'Home mortgage',value:owed(shared.mortgageBalance,shared.mortgageMonths)});
  }
  if (plan.estatePlan?.homeValue>0 && plan.estatePlan.homeGrowth) {
    shared.estatePlan={...plan.estatePlan,homeValue:cents(plan.estatePlan.homeValue*(1+plan.estatePlan.homeGrowth/100)**years)};
    moved.push({name:'Home value',value:money(shared.estatePlan.homeValue)});
  }
  if (plan.propertyDebt) {
    const loans=moveLoans(plan.propertyDebt,start,year);
    check=loans.check;
    shared.propertyDebt={...loans.data,properties:plan.propertyDebt.properties.map(property=>{
      // Anything bought on a known date already follows the calendar.
      if (property.startYear!=null || (property.saleYear!=null && property.saleYear<year)) return property;
      const months=Math.max(0,property.months-years*12);
      const balance=cents(mortgageYear(property.balance,property.apr,property.months,0,years*12).remaining);
      const value=cents(property.value*(1+property.growth)**years);
      moved.push({name:property.name,value:'Worth '+money(value)+(property.balance>0 ? ', '+owed(balance,months) : '')});
      return {...property,value,balance,months};
    })};
    moved.push(...loans.moved);
  }
  // Money received or sold before the new first year is in the new balances.
  shared.inheritances=plan.inheritances?.map(event=>{
    if (!event.included || pendingInheritance(event,start,Infinity) || !pendingInheritance(event,year,Infinity)) return event;
    moved.push({name:event.name ? 'Inheritance: '+event.name : 'Inheritance',value:'Now part of your balances'});
    return {...event,included:false};
  });
  if (!shared.inheritances) delete shared.inheritances;
  const age=(person,owner)=>{
    const expected=person.currentAge+years;
    const currentAge=ages[owner] ?? expected;
    const next=updatePerson(person,{currentAge},year);
    // The birth year hasn't changed, so an earlier confirmation still holds.
    return currentAge===expected ? {...next,rmdAgeChecked:person.rmdAgeChecked} : next;
  };
  const next=inputs.mode==='couple'
    ? {...inputs,couple:{...inputs.couple,shared,
      primary:age(inputs.couple.primary,'primary'),spouse:age(inputs.couple.spouse,'spouse')}}
    : age(shared,'individual');
  return {inputs:next,moved,check};
}

// Entries that only the person can confirm, and only when the plan uses them.
export function afterUpdate(inputs,results,year) {
  const people=planPeople(inputs).map(owner=>personIn(inputs,owner));
  const past=results.yearlyData.filter(row=>row.year<year);
  return [
    past.some(row=>row.conversion>0) && 'Roth conversions you made',
    people.some(person=>person.contribRothIra>0) && 'money you added to a Roth IRA',
    propertyHousehold(inputs).balanceTaxable>0 && 'what you paid for your brokerage investments',
  ].filter(Boolean);
}

// The portfolio the plan projected for the day before the new first year.
export const expectedBalance=(results,year)=>results.yearlyData.find(row=>row.year===year-1)?.total ?? null;

export function previewUpdate(moved,review) {
  if (review.rows.length) return previewBalances(moved,review);
  const issue=inputError(moved);
  if (issue) throw Error(issue);
  return {inputs:moved,results:simulatePlan(moved),basisWarning:''};
}

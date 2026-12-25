import { timelineEvents } from './timelineModel.js';
import { firstClaimMonth } from '../finance/policy.js';
import { annualTasks, months, newYear, taskList } from './trackingModel.js';

const prompts = {
  'Retirement':'Check your last paycheck and where your first retirement withdrawals will come from.',
  'Already retired':'Check that your account balances and retirement income are up to date.',
  'Social Security claim':'Compare the expected benefit with your latest estimate and check when you want payments to start.',
  'Pension starts':'Check the first payment date and the amount you expect to receive.',
  'Part-time income ends':'Look at which account will cover the gap when these paychecks stop.',
  'Medicare enrollment':'Check when your current coverage ends and whether you’ve allowed for premiums.',
  'First projected Roth conversion':'Compare the tax bill with and without the conversion.',
  'First projected required withdrawal':'Check the amount and timing with your account provider.',
  'Modeled death':'Check whether the surviving partner’s income will cover the household’s bills.',
  'Last mortgage payment':'Review your budget after the final payment. Keep property taxes and insurance in mind.',
  'Home sale':'Check what you’d have left after the mortgage and selling costs.',
  'Move to another state':'Revisit your housing costs and the state tax settings for the move.',
  'One-time expense':'Check which accounts you’d use for this bill.',
  'Long-term care starts':'Review how much care could cost and how long you expect to need it.',
  'Inheritance':'Try the plan without this money to see how much depends on it.',
  'Social Security cut':'Check what a smaller benefit would mean for your budget.',
  'Market decline':'Compare the projected loss with the cash available for bills.',
  'First year with a shortfall':'See which bills your income and portfolio can’t cover this year.',
  'Plan ends':'Check whether you’d like to plan for a longer retirement.',
};

// Use the dates already in the plan. Keep annual milestones annual if a month is unknown.
function datedEvent(event,inputs) {
  const {field,owner}=event.edit ?? {};
  const person=inputs.mode==='couple'?inputs.couple[owner]:inputs;
  const key={retirementAge:'retirementMonth',medicareStartYear:'medicareStartMonth',deathYear:'deathMonth',expenseYear:'expenseMonth'}[field];
  const month=field==='ssAge'?firstClaimMonth(person):person?.[key];
  // A first eligible month of 13 falls in January of the following year.
  if (month===13) return {...event,year:event.year+1,month:1};
  return {...event,month};
}

export function roadmap({inputs,results,real,actions={},horizon=1,now=new Date()}) {
  const year=now.getFullYear();
  const month=now.getMonth()+1;
  const next=year+horizon;
  const first=results.yearlyData[0]?.year;
  const events=timelineEvents(inputs,results,real).map(event=>datedEvent(event,inputs));
  const items=[];
  const suggested=new Set();
  for(const row of results.yearlyData) {
    if(row.year<year || row.year>next || (row.year===next && month===1)) continue;
    const record=actions[row.year] || newYear();
    const tasks=taskList(annualTasks(inputs,results,row.year,real),record);
    const inWindow=t=>!t.month || ((row.year!==year || t.month>=month) && (row.year!==next || t.month<month));
    const dates=events.filter(e=>e.year===row.year && e.label!=='Plan begins' && inWindow(e))
      .sort((a,b)=>(a.month||0)-(b.month||0)).map(event=>{
      const label=event.label.split(' · ').at(-1);
      if(event.edit?.field==='saleYear' && event.detail) return {label,detail:event.detail+'. '+prompts[label]};
      return {label:event.month?months[event.month-1]+' · '+event.label:event.label,detail:prompts[label] || 'Check how this change fits your spending plans.'};
    });
    const pending=tasks.filter(t=>!t.done && inWindow(t) && (t.id!=='dates' || dates.length));
    const period=row.year===year && month>1?'From '+months[month-1]:
      row.year===next?'Through '+months[month-2]:'';
    const nextTask=pending.find(t=>!t.custom && t.id!=='dates' && !suggested.has(t.id));
    if (nextTask) suggested.add(nextTask.id);
    items.push({year:row.year,age:row.age,spouseAge:row.spouseAge,period,dates,
      reminders:pending.filter(t=>t.custom).sort((a,b)=>(a.month||0)-(b.month||0)),
      nextTask,remaining:pending.length});
  }
  return {items,first};
}

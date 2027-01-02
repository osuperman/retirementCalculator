import { expectsInheritance, inheritanceScenario } from '../finance/inheritances.js';
import { yearLabel } from './yearLabels.js';
import { computeShortfallInfo, fmtMoneyFull as money, getDisplayInputs, simulatePlan } from '../finance/engine.js';
import { inputError } from '../finance/inputValidation.js';
import { decisionLimits, decisionMetrics } from '../finance/decisionSearch.js';
import { withdrawalOrders } from '../finance/fieldLabels.js';
import { budgetForLevel } from '../finance/lifestyle.js';

export function decisionOwners(inputs) {
  return inputs.mode==='couple' ? ['primary','spouse'] : ['individual'];
}

export function ownerName(inputs,owner) {
  return owner==='individual' ? 'You' : inputs.couple[owner].name || (owner==='primary'?'Primary':'Spouse');
}

const person = (inputs,owner)=>owner==='individual'?inputs:inputs.couple[owner];
const edit = (inputs,owner,changes) => owner==='individual' ? {...inputs,...changes}
  : {...inputs,couple:{...inputs.couple,[owner]:{...inputs.couple[owner],...changes}}};

// Each note is tied to an observed cash flow or setting. Use opening prices
// for flows, as in the tax and healthcare reports.
export function decisionNotes(inputs,results) {
  if (!results.summary.calculationValid || !results.yearlyData.length) return [];
  const plan=getDisplayInputs(inputs);
  const rows=results.yearlyData;
  const info=computeShortfallInfo(results);
  const base=decisionMetrics(inputs,results);
  if (!base) return [];
  const notes=[];
  const add=(title,detail,link,target)=>notes.push({title,detail,link,target});
  const real=(amount,row)=>amount / (1+plan.inflation)**(row.year-rows[0].year);
  if (info.status==='danger') {
    add('When might your bills exceed the money available?', 'You may need an extra '+money(base.unpaid)+' across all the years your income and portfolio fall short.'+
      (info.protectedReserveCash?' The cash reserve also limits withdrawals. Review that rule before changing spending.':' Compare smaller adjustments to spending or timing.'),
      'Find the smallest changes',{mode:'optimize'});
  } else {
    add('How much room do you have for surprises?', 'With your current assumptions, you could cover your bills and finish with '+money(base.ending)+'. Try raising your portfolio goal to see how much extra you could set aside.',
      'Test a portfolio goal',{mode:'optimize'});
  }
  const working=decisionOwners(inputs).filter(owner=>{
    const p=person(inputs,owner);
    return p.currentAge<p.retirementAge && !p.salaryIncome && !p.salaryConfirmed;
  });
  if (working.length) add('Check pay before comparing dates',
    'No salary is confirmed for '+working.map(o=>o==='individual'?'your working years':ownerName(inputs,o)).join(' and ')+'. Changing retirement dates may shift contributions without adding pay.',
    'Edit income',{page:'income',setting:'salaryIncome',owner:working[0]});
  if (plan.creditCardDebt>0) add('Review debt payments',
    'Your opening credit card balance is '+money(plan.creditCardDebt)+'. Check the payment and interest rate before weighing cuts to retirement spending.',
    'Edit debts',{tab:'debts'});
  const first=rows.find(r=>r.phase!=='accumulation' && r.grossWithdrawal>0);
  if (first) add('What if markets fall when you first take money out?',
    'Your first retirement withdrawal could be '+money(real(first.grossWithdrawal,first))+' in '+yearLabel(first.year,results)+'. Try the same returns in a different order to see how early losses affect later bills.',
    'Test return sequences',{tab:'stress',mode:'sequence'});
  const extra=rows.filter(r=>r.irmaaSurcharge>0);
  if (extra.length) add('What could raise your Medicare premiums?',
    'Your first projected surcharge is in '+yearLabel(extra[0].year,results)+'. Extra charges total '+money(extra.reduce((sum,r)=>sum+real(r.irmaaSurcharge,r),0))+' over '+extra.length+(extra.length===1?' year.':' years.')+' Check the income history behind them.',
    'Open Projected healthcare costs',{tab:'healthReport',view:2});
  const required=rows.find(r=>r.rmdAmount>0);
  if (required) add('Look ahead to required withdrawals',
    'Your first required withdrawal from your own accounts could be '+money(real(required.rmdAmount,required))+' in '+yearLabel(required.year,results)+'. Compare how conversions affect taxes and later withdrawals.',
    'Compare Roth schedules',{tab:'roth'});
  if (decisionOwners(inputs).some(owner=>decisionLimits(inputs,owner).claim>0))
    add('Check Social Security timing','There’s still time to compare start dates. If you wait for a larger benefit, how much more would you need to take from your accounts in the meantime?',
      'Compare claiming ages',{tab:'strategies',kind:'social'});
  add('Set a limit on spending cuts',plan.lifestyleBudget?.enabled
    ? 'Your detailed budget protects essentials. See how much flexible spending actually changes in a downturn.'
    : 'Your plan uses a single annual budget. Check what a cut would mean in dollars and mark essentials under Spending → Everyday costs in retirement.',
    'Test spending guardrails',{tab:'guardrails'});
  return notes;
}

// Fixed, transparent variations of the current plan. Each is projected by
// the same engine as the working plan. No financial facts are filled in.
export function scenarioIdeas(inputs,results) {
  const baseline=decisionMetrics(inputs,results);
  if (!baseline) return null;
  const choices=[];
  let invalid=0;
  const offer=(plan,title,reason)=>{
    if (inputError(plan)) {invalid++;return;}
    const projection=simulatePlan(plan);
    const metrics=decisionMetrics(plan,projection);
    if (!metrics) {invalid++;return;}
    choices.push({...metrics,title,reason});
  };
  const household=inputs.mode==='couple'?'shared':'individual';
  const shared=person(inputs,household);
  for (const owner of decisionOwners(inputs)) {
    const p=person(inputs,owner);
    const who=owner==='individual'?'':ownerName(inputs,owner)+': ';
    const limits=decisionLimits(inputs,owner);
    const earlier=baseline.meets && p.retirementAge>p.currentAge+1;
    if (earlier || limits.delay>0) {
      const retirementAge=p.retirementAge+(earlier?-1:1);
      offer(edit(inputs,owner,{retirementAge}),who+'Retire at '+retirementAge,
        'Move retirement one year '+(earlier?'earlier':'later')+'. Pay and contributions follow the plan’s work assumptions. Pension and benefit ages stay fixed.');
    }
    if (limits.claim>0) {
      const ssAge=p.ssAge+1;
      offer(edit(inputs,owner,{ssAge}),who+'Claim at '+ssAge,'Delay Social Security by one year. Check whether your accounts can cover the longer wait.');
    }
  }
  const budget=shared.lifestyleBudget;
  if (budget?.enabled && budget.level==='desired' && budget.items.some(i=>i.desired>i.essential)) {
    offer(edit(inputs,household,budgetForLevel(shared,'essential')),'Essentials only','Use essential amounts for every category and keep the same phases and other bills.');
  } else if (!budget?.enabled && shared.baseExpenses>0) {
    const baseExpenses=shared.baseExpenses*(baseline.meets?1.05:.95);
    offer(edit(inputs,household,{baseExpenses}),baseline.meets?'Spend 5% more':'Spend 5% less',
      'Test a lifestyle budget of '+money(baseExpenses)+' a year. Your other costs for health, housing and care stay the same.');
  }
  const strategy=shared.cashStrategy==='cashFirst'?'cashLast':'cashFirst';
  if (shared.balanceCash>0) offer(edit(inputs,household,{cashStrategy:strategy}),withdrawalOrders[strategy],
    strategy==='cashFirst' ? 'This withdrawal order sets no cash aside. Compare income taxes and your ending portfolio value.' : 'Use brokerage and pre-tax retirement accounts before cash. Compare income taxes and your ending portfolio value.');
  if (expectsInheritance(shared))
    offer(edit(inputs,household,inheritanceScenario(shared)),'Without an inheritance','Exclude future inheritances and leave all current account balances unchanged.');
  if (shared.retirementShockRate==null && shared.postReturn>-.2)
    offer(edit(inputs,household,{retirementShockRate:-.2}),'A loss at retirement','Use a 20% investment loss before fees in the first retirement year, then return to your current rates.');
  return {baseline,choices,invalid};
}

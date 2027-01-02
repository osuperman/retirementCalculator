import { budgetAtAge } from '../finance/lifestyle.js';
import { personName } from '../finance/fieldLabels.js';
import { HOME_COSTS } from '../finance/policy.js';
import { monthlyBudget } from '../finance/schedule.js';
import { COST_SECTIONS, healthcareHelpSection, healthcareSection, workingSection } from './navigation.js';
import { monthNames } from './healthcareDates.js';
import { yearInText } from './yearLabels.js';

const costNames={
  monthlyRent:'Rent',homeInsurance:'Home insurance',homeSchoolTax:'School taxes',
  homePropertyTax:'City, town and county taxes',homeFees:'HOA or condo fees',homeRepairs:'Repairs and upkeep',
  mortgageBalance:'Mortgage',expenseAmount:'One-time cost',careCost:'Long-term care',
};
const incomeNames={salaryIncome:'Pay available for bills',partTimeIncome:'Part-time pay',ssIncome:'Social Security',pensionIncome:'Pension'};
const spending=(section,field,label,other)=>({tab:'settings',page:'spending',section,field,label,...other});
const source=(field,group=0)=>({tab:'budget',section:COST_SECTIONS[group],field,
  label:field==='homeFees'?'Edit HOA or condo fees':'Edit '+costNames[field].toLowerCase()});
const total=items=>items.reduce((sum,item)=>sum+item.amount,0);
const nameOf=(inputs,owner)=>owner ? personName(inputs,owner)+': ' : '';
const propertySource=(plan,name,property=true)=>({
  tab:property?'property':'debts',name,label:'Edit '+name,
  index:plan.propertyDebt[property?'properties':'debts'].findIndex(item=>item.name===name),
});

// Apportion the actual rounded annual amount by the entries active that year.
// Changes to the common inflation factor, spending scale or phase affect them all.
function allocate(items,amount,add) {
  const sum=total(items);
  if (sum>0) for (const item of items) add(item.label,amount*item.amount/sum,item.source);
}

function recurringBills(row,plan,add,notes) {
  const {schedule}=row;
  const c=schedule.calendar;
  const monthly=(label,amount,source)=>add(label,amount/schedule.monthsAlive,source);
  const annual=(field,section,label,amount)=>{
    const entries=Object.entries(plan[field+'Items'] ?? {});
    const link=spending(section,field,field==='workingExpenses'?'Edit working costs':'Edit survivor costs');
    if (entries.length && amount) {
      allocate(entries.map(([name,value],index)=>({label:label+': '+name,amount:value,
        source:{...link,index,label:(field==='workingExpenses'?'Edit working costs: ':'Edit survivor costs: ')+name}})),amount,monthly);
    } else monthly(label,amount,link);
  };
  if (c.working>0) {
    annual('workingExpenses',workingSection,'Before retirement',row.workingCosts);
    if (plan.workingExpenses==null) notes.push({text:'Costs before retirement are blank. The plan assumes you spend unassigned pay.',
      source:spending(workingSection,'workingExpenses','Edit costs before retirement')});
    else if (!plan.workingExpenses) notes.push({text:'You entered $0 for costs before retirement.',
      source:spending(workingSection,'workingExpenses','Edit costs before retirement')});
  }
  const hasSurvivor=c.survivorFraction>0 && plan.survivorBaseExpenses!=null;
  const survivor=hasSurvivor && c.survivorSpending ? c.retirement*c.survivorSpending/(c.together+c.survivorSpending) : 0;
  const household=c.retirement-survivor;
  const budget=plan.lifestyleBudget;
  if (household && budget?.enabled) {
    const active=budget.items.map((item,index)=>({
      label:item.label,amount:row.age>=(item.from ?? 0) && row.age<=(item.to ?? 150) ? item[budget.level] : 0,
      source:{tab:'lifestyle',field:'categories',index,label:'Edit '+item.label},
    }));
    allocate(active,household,monthly);
  } else if (household) {
    monthly('Everyday costs in retirement',household,{tab:'lifestyle',field:'annual',label:'Edit annual amount'});
  } else if (row.phase!=='accumulation' && !(hasSurvivor && c.survivorFraction===schedule.monthsAlive/12)) {
    notes.push(budget?.enabled
      ? {text:'The everyday categories add up to $0 this year.',source:{tab:'lifestyle',field:'categories',label:'Edit categories'}}
      : {text:plan.retirementSpendingZeroConfirmed ? 'You confirmed $0 for everyday costs in retirement.' : 'Everyday costs in retirement are blank.',
        source:{tab:'lifestyle',field:'annual',label:'Edit annual amount'}});
  }
  if (hasSurvivor) annual('survivorBaseExpenses','Surviving spouse','Surviving spouse',survivor);
  const phase=budgetAtAge(plan,row.age)?.phase;
  if (phase && row.phase!=='accumulation' && (household || !hasSurvivor))
    notes.push({text:'The “'+phase.label+'” phase uses '+phase.percent+'% of the everyday budget.',
      source:{tab:'lifestyle',field:'phases',index:budget.phases.indexOf(phase),label:'Edit spending phase'}});
  if (c.working>0 && c.working<1 && row.phase!=='accumulation')
    notes.push({text:'In the year retirement begins, the calendar spreads the working and retirement budgets across the year.'});
  monthly('Automatic spending cut',-row.flexCut,{tab:'guardrails',label:'Open When to cut spending'});
  monthly('Combined credit card payment due',c.debtDue,{tab:'debts',label:'Edit credit cards'});
  monthly('Medicare income surcharge',row.irmaaSurcharge,{tab:'healthReport',label:'Open Projected healthcare costs'});
  monthly('Rent',schedule.rentPaid,source('monthlyRent'));
  monthly('Long-term care',schedule.care,source('careCost',1));
  allocate(HOME_COSTS.map(key=>({label:costNames[key],amount:plan[key] || 0,source:source(key)})),schedule.home,monthly);
  for (const property of c.properties ?? [])
    monthly(property.name+': Ownership costs',property.annualCosts,propertySource(plan,property.name));
}

function incomeNotes(row,rows,months,month,inputs,plan) {
  if (Math.abs(month.income)>=.005) return [];
  const notes=[];
  // Use the calendar after withholding and benefit rules, not the requested claim date.
  for (const projected of rows) {
    if (projected.year<row.year) continue;
    if (projected.year!==row.year && !(projected.wages || projected.partTime || projected.ss || projected.pension || projected.schedule.additional?.rent)) continue;
    const calendar=projected.year===row.year ? months : monthlyBudget(projected,plan,inputs);
    const next=calendar.find(m=>(projected.year>row.year || m.month>month.month) && m.income>=.005);
    if (next) {
      notes.push('The next projected income is in '+monthNames[next.month-1]+' '+yearInText(projected.year,projected)+'.');
      break;
    }
  }
  if (!notes.length) notes.push('No later month shows positive income in this projection.');
  for (const owner of row.ownerDetails ? ['primary','spouse'] : [null]) {
    const person=owner ? inputs.couple[owner] : inputs;
    const age=owner ? row[owner+'Age'] : row.age;
    const working=age<person.retirementAge || (age===person.retirementAge && month.month<(person.retirementMonth || 1));
    if (!working || person.salaryIncome>0 || (person.deathYear && person.deathYear*12+person.deathMonth<row.year*12+month.month)) continue;
    notes.push(nameOf(inputs,owner)+(person.salaryConfirmed ? 'Salary was entered as $0.' : 'Salary is blank.'));
  }
  if (row.unassignedPay>0) notes.push('Pay you’re assumed to spend elsewhere is left out of this calendar.');
  return notes;
}

export function monthDetail(row,rows,inputs,months,month) {
  const plan=inputs.couple && inputs.mode==='couple' ? inputs.couple.shared : inputs;
  const c=row.schedule.calendar;
  const bills=[], income=[], notes=[];
  const add=(label,amount,source)=>{if (amount) bills.push({label,amount,source});};
  if (c && month.month<=row.schedule.monthsAlive) recurringBills(row,plan,add,notes);
  for (const {key,owner,amount} of month.sources.bills) {
    if (key==='recurring') {
      if (!c) add('Recurring bills',amount);
    } else if (key==='loan') {
      const loan=c?.loans[owner];
      if (loan) add(loan.name+(loan.property?': Mortgage':': Payment'),amount,propertySource(plan,loan.name,loan.property));
      else add('Loan payment',amount,{tab:'debts',label:'Edit loans'});
    } else if (key==='property') {
      if (!c) add('Property purchases and sale costs',amount,{tab:'property',label:'Edit properties'});
      for (const property of c?.properties ?? []) {
        const link=propertySource(plan,property.name);
        add(property.name+': Cash for purchase',property.purchaseCash,link);
        add(property.name+': Cash due at sale',property.saleDeficit,link);
      }
    } else if (key==='healthcarePre65' || key==='healthcarePost65') {
      const before=key==='healthcarePre65';
      const label=nameOf(inputs,owner)+(before?'Healthcare before Medicare':'Healthcare with Medicare');
      add(label+(before && row.acaSubsidy>0?' after premium assistance':''),amount,
        spending(healthcareSection,key,'Edit '+(owner ? personName(inputs,owner)+'’s ' : '')+'healthcare costs',{owner}));
    } else add(costNames[key],amount,source(key,key==='expenseAmount'?1:0));
  }
  if (row.acaSubsidy>0) notes.push({text:'The plan subtracts estimated Marketplace premium assistance from costs before Medicare.',
    source:spending(healthcareHelpSection,'acaAnnualPremium','Edit Marketplace premiums')});
  // The annual projection rounds some costs before allocating monthly bills.
  // Show the difference explicitly instead of assigning it to a user entry.
  const adjustment=month.expenses-total(bills);
  if (Math.abs(adjustment)>1e-7) add(Math.abs(adjustment*row.schedule.monthsAlive)<3 ? 'Annual rounding adjustment' : 'Other projected costs',adjustment);
  for (const {key,owner,amount} of month.sources.income) {
    if (key==='rent' && c?.properties) {
      for (const property of c.properties) if (property.rent)
        income.push({label:property.name+': Rent after tax',amount:property.rent/row.schedule.monthsAlive,source:propertySource(plan,property.name)});
    } else if (key==='rent') income.push({label:'Rent after tax',amount,source:{tab:'property',label:'Edit properties'}});
    else if (key==='household') {
      if (Math.abs(amount)>1e-7) income.push({label:row.phase==='accumulation' && row.ownerDetails ? 'Household pay available for bills' : 'Household payroll and rounding adjustment',amount});
    } else {
      const label=nameOf(inputs,owner)+incomeNames[key];
      const same=income.find(item=>item.source?.field===key && item.source.owner===owner);
      if (same) same.amount+=amount;
      else income.push({label,amount,source:{tab:'settings',page:'income',field:key,owner,
        label:'Edit '+(owner?personName(inputs,owner)+'’s ':'')+(key==='salaryIncome'?'salary':key==='ssIncome'?'Social Security':incomeNames[key].toLowerCase())}});
    }
  }
  return {bills,income,notes,incomeNotes:incomeNotes(row,rows,months,month,inputs,plan)};
}

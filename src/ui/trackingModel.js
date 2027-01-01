import { computeShortfallInfo, fmtMoneyFull, getDisplayInputs, isShortfallYear } from '../finance/engine.js';
import { makeScenarioId } from './scenarioStore.js';
import { localDate, readTracking, validBalance } from './trackingStore.js';
import { timelineEvents } from './timelineModel.js';
import { inheritancesFor } from './inheritance.js';
import { editAccountsTitle } from './accountSections.js';

export const newYear = () => ({custom:[],done:[],note:''});
export const months=Array.from({length:12},(_,i)=>new Date(2020,i,1).toLocaleString('en-US',{month:'long'}));
export const money = n => n==null ? '—' : (n<0?'−':'') + fmtMoneyFull(Math.abs(n));

export function annualTasks(inputs,results,year,real=false) {
  const row = results.yearlyData.find(entry=>entry.year===year);
  if (!row) return [];
  const start = results.yearlyData[0].year;
  const factor = real ? (1+getDisplayInputs(inputs).inflation)**(year-start) : 1;
  const value = n => money(n/factor);
  const tasks=[];
  const add=(id,title,detail,link,target)=>tasks.push({id,title,detail,link,target});
  const page=id=>({tab:'settings',page:id});
  if (!results.summary.calculationValid) {
    add('review','Resolve the projection warning',results.summary.blockers?.[0]?.message ||
      results.summary.modelNotices?.[0] || 'Update missing inputs before using projected amounts.','Open Things to check',{tab:'history'});
    return tasks;
  }
  if (isShortfallYear(row,results.summary))
    add('shortfall','See how to cover the gap','Your plan could fall short by '+value(row.unmetCashFlow)+'. See whether changing your budget or retirement date helps.',
      'Compare changes',{tab:'decisions',mode:'optimize'});
  const milestones=timelineEvents(inputs,results,real).filter(e=>e.year===year && !e.target.year && !['Plan begins','Plan ends'].includes(e.label));
  if (milestones.length)
    add('dates','Confirm this year’s milestones',milestones.map(e=>e.edit?.field==='saleYear' && e.detail ? e.label+': '+e.detail : e.label).join(', '),'Check dates',{tab:'timeline'});
  if (row.phase==='accumulation') {
    // Employer deposits already include contributions to the Roth portion.
    const deposits=r=>(r.contribution401kApplied || 0)+(r.contributionMatchApplied || 0);
    const applied=row.ownerDetails ? Object.values(row.ownerDetails).reduce((sum,r)=>sum+deposits(r),0) : deposits(row);
    add('saving','Check your paycheck and contributions',applied>0
      ? 'Your plan includes '+value(applied)+' in workplace contributions, including any employer match. Does that match your statements?'
      : 'Compare your pay and workplace contributions with a recent statement.',
      editAccountsTitle,page('savings'));
  }
  if (row.rmdAmount>0 || row.inheritedRmdAmount>0) {
    const items=[];
    if (row.rmdAmount>0) items.push(value(row.rmdAmount)+' from your retirement accounts');
    if (row.inheritedRmdAmount>0) items.push(value(row.inheritedRmdAmount)+' from inherited accounts');
    add('rmd','Check required withdrawals','Projected amounts include '+items.join(' and ')+'. Verify the amounts and timing with your provider.',
      'Inspect accounts',{yearTab:'accounts'});
  }
  if (row.conversion>0)
    add('conversion','Check your Roth conversion','See how moving '+value(row.conversion)+' to a Roth account could affect your taxes.',
      'Compare conversions',{tab:'roth'});
  if (row.grossWithdrawal>0)
    add('draw','Plan your withdrawals','Your plan would withdraw '+value(row.grossWithdrawal)+' to help pay this year’s bills and taxes. Check which accounts you’d use.',
      'See the accounts',{yearTab:'accounts'});
  if (row.medicalCost>0 || row.irmaaSurcharge>0 || row.acaSubsidy>0)
    add('health','Review healthcare coverage',value(row.medicalCost || 0)+' in net medical costs.'+
      (row.irmaaSurcharge>0?' Includes a '+value(row.irmaaSurcharge)+' Medicare surcharge.':'')+
      (row.acaSubsidy>0?' Includes '+value(row.acaSubsidy)+' of Marketplace premium assistance.':''),
      'Review healthcare',{tab:'healthReport',view:row.irmaaSurcharge>0 || row.acaSubsidy>0 ? 2 : 0});
  const tax=row.fullYearTax ?? row.tax;
  if (tax>0)
    add('tax','Check withholding and tax payments','Compare payments with '+value(tax)+' in estimated income taxes and penalties, excluding payroll taxes.',
      'Inspect taxes',{yearTab:'taxes'});
  add('budget','Update spending estimates',row.spending>0
    ? 'Your plan allows for '+value(row.spending)+' in spending. Check whether any bills, like housing or care, appear twice.'
    : 'Estimate your everyday expenses, then check any housing or care costs you pay separately.',
    'Review spending',page('spending'));
  add('snapshot','Record a balance and save a snapshot','Use statements to track your portfolio and preserve the assumptions behind this year’s forecast.',
    'Open Plan history',{tab:'snapshots'});
  return tasks;
}

export function taskList(tasks,tracking) {
  return [...tasks,...tracking.custom.map(task=>({...task,custom:true,detail:task.month?'Planned for '+months[task.month-1]:''}))]
    .map(task=>({...task,done:tracking.done.includes(task.id)}));
}

export function reportTasks({inputs,results,year,real=false,scenarioId,draftKey},storage) {
  const tasks=annualTasks(inputs,results,year,real);
  if (!tasks.length) return [];
  const {group,error}=readTracking({scenarioId,draftKey,mode:inputs.mode},storage);
  if (error) return [{id:'unavailable',title:'Checklist unavailable',detail:error,done:false}];
  return taskList(tasks,group.actions[year] || newYear());
}

export function newCustomTask(title,month) {
  if (!title?.trim() || title.trim().length>160) throw Error('Enter an action of up to 160 characters.');
  if (month && (!Number.isInteger(month) || month<1 || month>12)) throw Error('Choose a month.');
  return {id:'custom-'+makeScenarioId(),title:title.trim(),month:month || null};
}

export function saveBalance(balances,entry,originalDate=null) {
  const row={date:entry.date,amount:Number(entry.amount),note:entry.note.trim()};
  const original=balances.find(r=>r.date===originalDate);
  const accounts=original?.accounts ?? entry.accounts;
  if ((original ?? entry).separateCards) row.separateCards=true;
  if (accounts) row.accounts=accounts;
  if (!String(entry.amount ?? '').trim() || !validBalance(row) || row.date>localDate())
    throw Error('Enter a valid date through today and a balance with at most two decimal places.');
  if (balances.some(r=>r.date===row.date && row.date!==originalDate))
    throw Error('That date already has a balance. Edit the existing entry or choose a different date.');
  return [row,...balances.filter(r=>r.date!==originalDate)].sort((a,b)=>b.date.localeCompare(a.date));
}

export function projectionFigures(results,inputs) {
  if (!results.summary.calculationValid || !results.yearlyData.length) return null;
  return {
    deposits:inheritancesFor(inputs,results),
    opening:results.summary.currentTotal,
    gap:computeShortfallInfo(results).firstShortfallYear,
    years:results.yearlyData.map(({year,total})=>({year,total})),
  };
}

export function captureSnapshot(inputs,results,title,note='') {
  const figures=projectionFigures(results,inputs);
  if (!figures) throw Error('Resolve the projection warning before capturing a snapshot.');
  if (!title.trim() || title.trim().length>80 || note.length>400) throw Error('Enter a snapshot name of up to 80 characters and a note of up to 400.');
  return {...figures,id:makeScenarioId(),time:Date.now(),title:title.trim(),note:note.trim(),inputs:structuredClone(inputs)};
}

// Captured year-end figures are immutable. Align by calendar year even when
// the projection start or horizon changed after capture.
export function comparisonRows(reference,comparison) {
  const byYear=new Map(comparison.years.map(row=>[row.year,row.total]));
  return reference.years.filter(row=>byYear.has(row.year)).map(row=>({
    year:row.year,before:row.total,after:byYear.get(row.year),difference:byYear.get(row.year)-row.total,
  }));
}

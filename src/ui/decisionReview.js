import { groupReport } from './savedComparison.js';
import { hasRetirementSpending } from './planStories.js';
import { yearLabel, yearSpan } from './yearLabels.js';
import { rateLabel } from './useSpendingSearch.js';

export const letter = i => 'ABCD'[i];
export const decisionPreset = 'Decision summary';
const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const money = n=>Number.isFinite(n) ? usd.format(n) : 'Unavailable';
const percent = n=>(100*n).toFixed(1)+'%';

// Each success is a completed run with all bills paid at the full budget.
// A range includes unfinished trials in the upper bound only.
export function matchedResult(test, target, samePeriod) {
  const {scores,source,date} = test;
  if (!scores) return null;
  const a = scores[0], b = scores[target];
  const complete = !a.unresolved && !b.unresolved;
  const difference = complete && samePeriod ? (b.funded-a.funded)*100/a.count : null;
  const message = !samePeriod ? 'Different projection dates. No rate difference shown.'
    : !complete ? 'No rate difference until all runs finish.'
    : difference===0 ? 'Both plans covered bills equally often.'
    : 'Plan '+letter(target)+'’s rate was '+Math.abs(difference).toFixed(1)+' percentage points '+
      (difference>0?'higher':'lower')+' than Plan A’s.';
  return {
    difference, message,
    caption:date+' · '+a.count+' matched markets · Plan '+letter(source)+' returns · No spending cuts · Seed '+a.seed,
    rates:[a,b].map(score=>rateLabel(score)+(score.unresolved ? ' ('+score.unresolved+' unresolved)' :
      ' ('+score.funded+' of '+score.count+')')),
  };
}

export function readyToCompare(plan) {
  return !plan.issue && hasRetirementSpending(plan.inputs,plan.results);
}

// Deliberate allowlist for screen, print and CSV. Do not pass plan names,
// owner names, tasks, notices, account labels or custom report titles through.
export function decisionSheet({plans,target,test,expired}, real, year) {
  if (expired) return null;
  const pair=[plans[0],plans[target]];
  if (!pair.every(p=>p && readyToCompare(p))) return null;
  const blocked=plans.flatMap((plan,i)=>readyToCompare(plan)?[]:['Plan '+letter(i)]).join(' and ');
  const report=groupReport(pair,real);
  const {samePeriod,bridge}=report;
  const basis=real?'Today’s dollars':'Future dollars';
  const selected=report.years.find(row=>row.year===year) ?? report.years.at(-1);
  const match=matchedResult(test,target,samePeriod);
  const shock=pair.some(p=>p.display.retirementShockRate!=null);
  const column=(name,fn)=>[name,...pair.map(fn)];
  const rows=[
    column('Projection dates',p=>yearSpan(p.start,p.end,p.results)),
    column('Retirement age',p=>p.spouseAge==null?String(p.retirementAge):p.retirementAge+' / '+p.spouseAge),
    column('Annual everyday budget¹',p=>money(p.display.baseExpenses)),
    column('Inflation per year',p=>percent(p.display.inflation)),
    column('First projected shortfall',p=>p.gap==null?'None in this plan':yearLabel(p.gap,p.results)),
    column('Total income tax and penalties',(_,i)=>money(report.taxes[i])),
    column('Total retirement healthcare',(_,i)=>money(report.medical[i])),
    column('Year under review',(p,i)=>selected.records[i]?yearLabel(selected.year,p.results):'Outside plan'),
    ...(!samePeriod || pair[0].end!==selected.year
      ? [column('Portfolio at that year’s end',(_,i)=>selected.records[i]?money(selected.records[i].total):'—')] : []),
    column('Ending portfolio value',(_,i)=>money(report.totals[i])),
  ];
  if (match) rows.push(['All bills paid without cuts',...match.rates]);
  const alternative='Plan '+letter(target);
  const summary=!samePeriod?'These plans cover different years. Compare each on its own dates.':
    bridge.net===0?'Both plans end with the same rounded portfolio value.':
    alternative+' could end with '+money(Math.abs(bridge.net))+(bridge.net>0?' more':' less')+' than Plan A.';
  const notes=[
    '¹ Today’s prices before budget phases. Healthcare is separate. For couples, ages show the first person, then the spouse.',
    'Income tax includes penalties and excludes payroll tax. Healthcare excludes separate long-term care costs.',
  ];
  if (shock) notes.push('A one-time retirement shock affects the projection. Matched tests replace that shock with a simulated return.');
  if (pair.some(p=>p.results.summary.modelNotices?.length)) notes.push('Review the assumptions flagged in Compare plans before deciding.');
  if (match && ![0,target].includes(test.source)) notes.push('Market assumptions came from another plan in the comparison.');
  if (match && [0,target].some(i=>test.scores[i].unresolved)) notes.push('The low end excludes unfinished tests from successes. The high end counts them as successes.');
  const questions=[
    pair.some(p=>p.gap!=null)?'Which costs could you adjust before the first shortfall?':
      pair[0].retirementAge!==pair[1].retirementAge?'How would the different retirement dates change your healthcare costs?':
      'Which expenses do you want to protect if returns fall?',
    match?'Which trade-off between covering bills and leaving money behind fits your priorities?':
      'Would seeing how often both plans cover bills in the same markets change your choice?',
  ];
  const market=match?match.caption+' · '+match.message:test.running?'Matched market test in progress.':
    blocked?'The market test includes all selected plans. Review '+blocked+' in Compare plans before testing.':
    'No matched result for this selection. Test the selected plans without spending cuts to compare them.';
  return {basis,summary,rows,notes,questions,market,blocked,headers:['Projection','Plan A · Baseline',alternative+' · Alternative'],
    date:new Date().toLocaleDateString('en-US',{dateStyle:'long'}),year:selected.year};
}

export function decisionCsv(sheet) {
  const rows=[[decisionPreset,sheet.date,sheet.basis],[sheet.summary],sheet.headers,...sheet.rows,
    [sheet.market],...[...sheet.notes,...sheet.questions].map(text=>[text])];
  return rows.map(row=>row.map(cell=>'"'+cell.replaceAll('"','""')+'"').join(',')).join('\r\n');
}

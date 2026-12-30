import {ownersFor} from './rothAnalysis.js';
import {editableRothAmounts} from './rothAmounts.js';
import {yearSpan} from './yearLabels.js';
import {getDisplayInputs} from '../finance/engine.js';

// Include money that arrives later or is withdrawn before a year-end balance is recorded.
export function hasRothConversionFunds(display,results) {
  return display.balance401k>0 || display.balanceTradIra>0 ||
    results.yearlyData.some(row=>row.k401>0 || row.tradIra>0 || row.conversion>0 || row.w401k>0 || row.wIra>0);
}

export function scheduleLabel({name,plan,conversion}) {
  if (name==='Open plan') return conversion>0 ? 'Current plan' : 'Current plan · No projected conversions';
  if (name==='Custom schedule') return 'Your proposed amounts';
  if (name==='Manual settings') return 'Amounts by age';
  const [target,window] = name.split(' · ');
  if (target==='Marketplace') return 'Marketplace income limit before age 65';
  if (target==='Medicare') return 'First Medicare surcharge threshold';
  if (target==='Primary' || target==='Spouse') {
    // The settings row already names the owner.
    if (!plan) return window === '$25k before SS' ? '$25,000 a year before Social Security' : name;
    return (plan.couple[target.toLowerCase()].name || target)+' · $25,000 before Social Security';
  }
  const period = {'before SS':'Before Social Security','65 onward':'From age 65','all retirement':'Throughout retirement',household:'Household'}[window];
  return period ? period+' · '+target+' bracket' : name;
}

export function reviewConcerns(choice) {
  const reasons = {
    'Above target':'Projected income exceeds this option’s target.',
    'Uses reserve':'This schedule draws on protected cash beyond what the plan without conversions uses.',
    'More cuts':'This schedule requires larger spending cuts than the plan without conversions.',
    Unresolved:'The planner couldn’t finish this estimate.',
  };
  return choice.issues.map(text=>reasons[text] ?? text+'.').join(' ');
}

// Keep the full list available. The short list shows the baseline, selection,
// and a distinct alternative, preferring options that passed the checks.
export function visibleOptions(choices, choice, best) {
  const current=choices[0];
  const selected=new Set([current,choice]);
  const candidates=[best,choices[1],...choices].filter(c=>c?.valid);
  for (const candidate of [...candidates.filter(c=>!c.issues.length),...candidates]) {
    if (selected.size===3) break;
    const same=[...selected].some(other=>candidate.series.length===other.series.length && candidate.series.every((row,i)=>{
      const prev=other.series[i];
      return row.conversion===prev.conversion && row.primary===prev.primary && row.spouse===prev.spouse;
    }));
    if (!same) selected.add(candidate);
  }
  return [...selected];
}

export function confirmSchedule(current,choice) {
  const old=editableRothAmounts(current.plan);
  const next=editableRothAmounts(choice.plan);
  const start=getDisplayInputs(current.plan).projectionStartYear;
  const owners=ownersFor(current.plan).map(owner=>{
    const person=owner==='individual' ? current.plan : current.plan.couple[owner];
    const name=owner==='individual' ? 'Your schedule' : person.name || (owner==='primary'?'Primary':'Spouse');
    const ages=[...new Set([...Object.keys(old[owner]),...Object.keys(next[owner])])]
      .filter(age=>(old[owner][age]||0)!==(next[owner][age]||0)).map(Number).sort((a,b)=>a-b);
    if (!ages.length) return name+' · Yearly targets stay the same.';
    const year=age=>start+age-person.currentAge;
    return name+' · '+ages.length+' '+(ages.length===1?'year':'years')+' affected · '+yearSpan(year(ages[0]),year(ages.at(-1)),current.plan);
  });
  const rule=choice.name==='Manual settings'
    ? 'The plan will use the amounts by age again. They stop at Social Security.'
    : 'Yearly targets replace the amounts by age. Years without targets use $0. Review these fixed amounts again if your plan changes.';
  return ['Apply “'+choice.label+'” to your current plan?',...owners,rule,reviewConcerns(choice),
    'This edits your projection. Nothing is saved or transferred.'].filter(Boolean).join('\n\n');
}

import { indexDestinations, searchDestinations, words } from './plannerSearch.js';
import { withHelp } from './helpSearch.js';
import { fieldDestinations } from './searchFields.js';
import { healthcareSection, YEAR_TABS } from './navigation.js';
import { accountSections } from './accountSections.js';
import { yearLabel } from './yearLabels.js';

const labels={
  best:'Best match', edit:'Change your plan', compare:'Compare your options',
  explore:'Test a scenario', review:'Review your projections', manage:'Manage your plans',
  help:'Questions and definitions',
};

function category(item) {
  if (item.action==='View' || item.action==='Explain') return 'review';
  if (item.tab==='roth' && item.mode==='edit') return 'edit';
  if (item.tool==='changes' || item.tool==='newYear') return 'edit';
  if (item.tool==='save' || item.tool==='actions' || item.tool==='backup') return 'manage';
  if (item.tool) return 'help';
  if (item.tab==='settings' || ['budget','lifestyle','debts','property'].includes(item.tab)) return 'edit';
  if (['strategies','roth','compare','decisions','savedCompare'].includes(item.tab)) return 'compare';
  if (['risk','stress','forecast','guardrails'].includes(item.tab)) return 'explore';
  if (['center','snapshots','annual','history'].includes(item.tab)) return 'manage';
  return 'review';
}

export function searchAction(item) {
  const action={edit:'Edit',compare:'Compare',explore:'Test',review:'View',manage:'Manage',help:'Help'};
  return item.action || action[category(item)];
}

const isHealthcareEntry=item=>item.section===healthcareSection && !item.key && !item.anchor;

export function groupResults(results) {
  if (!results.length) return [];
  const [first,...rest]=results;
  const groups=new Map([['best',[first]]]);
  for (const item of rest) {
    const pair=first.who && item.who && first.key===item.key && first.owner!==item.owner && groups.get('best').length===1;
    const marketChoice=first.stress==='crash' && item.id==='risk';
    const healthcareChoice=first.id==='healthReport' && isHealthcareEntry(item);
    const group=pair || marketChoice || healthcareChoice || item.guideFor===first.id ? 'best' : category(item);
    if (!groups.has(group)) groups.set(group,[]);
    groups.get(group).push(item);
  }
  return Object.entries(labels).flatMap(([id,label])=>{
    const items=groups.get(id);
    if (!items) return [];
    return [{id,label:id==='best' && items.length>1?'Best matches':label,items}];
  });
}

// Add phrases to the same destinations used by the menus and reports.
const aliases={
  'strategies-social':'collect benefits delay wait compare ages begin claim',
  'strategies-retirement':'stop working compare dates ages age',
  'strategies-pension':'compare pension options income lump sum',
  'strategies-cash':'compare order of withdrawals',
  'taxReport-2':'social security taxes taxable benefits',
  'stress-benefits':'reduce reduction benefits smaller lower',
  'stress-crash':'test a stock market crash decline',
  'years-taxes':'social security amounts payments income benefits yearly',
  'years-accounts':'account balances withdrawals rollover',
  'report-taxes':'social security tax income',
  'report-assets':'account balances',
  'report-health':'healthcare medicare costs',
  'report-spending':'budget expenses',
  roth:'compare roth conversions schedule',
  plan:'will my money last',
  reports:'report print download save PDF',
  savedCompare:'compare saved plans side by side',
  center:'where are my saved plans',
  debts:'borrow money payoff credit card cards',
  lifestyle:'monthly expenses retirement spending',
  timeline:'when events happen',
};
export function searchIndex(catalog, labels, inputs, preview) {
  const destinations=catalog.map(item=>({
    ...item,keywords:item.keywords+' '+(aliases[item.id] || ''),
  }));
  return [
    ...indexDestinations(destinations,labels),
    ...indexDestinations(fieldDestinations(labels,inputs,preview)),
  ];
}

const preferred=new Set(['retirementAge','pensionStartAge','medicareStartYear','rmdStartAge',
  'mortgageBalance','inflation','salaryIncome','cashStrategy','balance401k','balanceCash','balanceHsa']);
const social=/\bsocial\b/;
const commonDestinations=[
  [/^roth$/,'roth'],[/^(?:(?:print|save|download) (?:a )?)?reports?$/,'reports'],[/^tax$/,'taxReport-0'],
  [/^simulation$/,'risk'],[/^will (?:my |our )?money last$/,'plan'],
  [/^credit cards?( debt| balance)?$/,'debts'],[/^retirement (spending|budget)$/,'lifestyle'],
  [/^how much can i spend(ing)?$/,'question-monthly'],
];

function request(text) {
  const raw=words(text).join(' ');
  const define=/^(?:what (?:is|are|does)|define|meaning of|definition of)\b|\b(?:definition|meaning)$/.test(raw);
  const compare=/\b(?:compare|comparison|versus|vs|should|better|best|delay|wait|earlier|later)\b/.test(raw);
  const edit=/\b(?:set|edit|change|enter|update|add|adjust|modify|choose|input)\b/.test(raw);
  const stress=/\b(?:what if|stress|test|crash|cut|reduce|reduction)\b/.test(raw);
  const review=/\b(?:review|report|projection|dashboard|show|see|projected|paid)\b/.test(raw);
  const intent=define?'help':edit?'edit':stress?'explore':compare?'compare':review?'review':'';
  const year=raw.match(/\b(?:19|20|21|22|23|24)\d\d\b/)?.[0];
  const healthcare=/\b(?:medicare|healthcare|health insurance|turn(?:ing)? 65)\b/.test(raw);
  const subject=raw.replace(/^(?:where|how) (?:do|can) (?:i|we) /,'').replace(/\bset up\b/g,'set');
  const topic=subject.replace(/\b(?:my|our|the|set|change|edit|enter|show|review|update|open)\b/g,' ').replace(/\s+/g,' ').trim();
  // “Update balance” means the accounts. A mortgage or card balance names the debt.
  const destination=topic==='balance' ? intent==='edit' ? 'settings-savings' : 'accounts'
    : commonDestinations.find(([pattern])=>pattern.test(topic))?.[1];
  const crash=/^(?:crash|market cra(?:s|sh)?|stock crash)$|\bmarket (?:crash(?:es)?|decline|drop|drops|plunge)\b/.test(raw)
    && !/\b(?:inflation|social security|spending|other setbacks|order|history|historical)\b/.test(raw);
  let phrase=subject
    .replace(/^(?:review \d+ items?|\d+ items? to review)$/, 'things to check')
    .replace(/\b(?:collecting|collect|claiming|draw|drawing|begins?|beginning|starts|starting|started|take|receive)\b/g,'start')
    .replace(/\bages\b/g,'age')
    .replace(/\b(?:cost|price) of living\b/g,'inflation')
    .replace(/\b(?:compare|comparison|should|better|best|versus|vs|delay|wait|until|earlier|later|try|test|review|projected|adjust|modify|choose|input|like|need)\b/g,' ')
    .replace(/\b(?:19|20|21|22|23|24)\d\d\b/g,'year')
    .replace(/\b(?:why|paying|owe|pay)\b/g,word=>raw.includes('tax') ? ' ' : word)
    .replace(/\s+/g,' ').trim();
  if (healthcare) {
    phrase=phrase.replace(/\b(?:takes over|start over|kicks? in)\b/g,'start')
      .replace(/\bturn(?:ing)? 65\b/g,'age 65')
      .replace(/\b(?:after|in|during|while) (?:i |we |you )?retirement(?: but)?\b/g,'')
      .replace(/\b(?:between retirement and|retirement before) medicare\b/g,'before medicare')
      .replace(/\bdifference between\b/g,'')
      .replace(/\b(?:budget|pay|how much|put in)\b/g,'cost')
      .replace(/\bput\b/g,'enter')
      .replace(/\bper year\b/g,'yearly').trim();
    // Marketplace assistance can apply before Medicare. A request for help
    // with Medicare premiums alone should not suggest the Marketplace switch.
    if (/\b(?:assistance|subsidy|help)\b/.test(raw)) phrase=phrase.replace(/\bbefore medicare\b/g,'');
  }
  // "When should I collect?" is a common way to ask about claiming benefits.
  if (!social.test(raw) && /\b(?:collect|collecting|claim)\b/.test(raw) && !/\b(?:pension|insurance|inherited|tax|rent)\b/.test(raw)) {
    phrase+=' social security';
  }
  if (social.test(phrase) && !stress && !year) phrase=phrase.replace(/\b(?:6[0-9]|70)\b/g,'age');
  if (social.test(phrase) && compare && !edit && !stress && !/\b(?:tax|roth|pension|medicare|spouse)\b/.test(raw)) {
    phrase='social security';
  }
  return {raw,topic,phrase,year,intent,destination,crash};
}

function priority(item, {raw,topic,phrase,intent,destination,crash}) {
  const group=category(item);
  const exact=words(item.title).join(' ')===raw;
  if (crash && (item.stress==='crash' || item.id==='risk')) return item.stress==='crash'?1100:1050;
  if (item.formerNames?.some(name=>words(name).join(' ')===raw)) return 950;
  if (intent==='help' && item.term) return 1000;
  // With “Use cash first” the amount is disabled. Open the section so the
  // reader can choose a different withdrawal order before entering a reserve.
  if (item.section===accountSections.reserve.title && (!intent || intent==='edit') &&
      /\b(reserve|emergency fund|cash (floor|buffer|cushion)|keep untouched)\b/.test(topic)) {
    if (item.key==='cashReserveFloor') return 900;
    if (!item.key) return 850;
  }
  if (item.id==='healthReport-1' && /\b(?:medicare|healthcare)\b/.test(raw) &&
      /\b(?:compare|comparison|vs|versus)\b/.test(raw)) return 850;
  if (item.id==='healthReport' && (intent==='review' || /\bby year\b/.test(raw)) &&
      /\b(?:medicare|healthcare)\b/.test(raw) && /\b(?:costs?|premium|spending)\b/.test(raw) &&
      !/\b(?:surcharge|subsidy|irmaa|hsa|report)\b/.test(raw)) return 850;
  if (item.id==='healthcare-example' && (/\b(?:example|estimate|calculate)\b/.test(raw) ||
      (/\binclude\b/.test(raw) && /\b(?:health|healthcare|medicare|insurance|premiums?)\b/.test(raw)))) return 850;
  if (isHealthcareEntry(item) && intent!=='review' &&
      /^(?:retirement )?(?:healthcare|health insurance)(?: costs?| spending)?(?:(?: in| for| while| after)? retirement)?$/.test(topic.replace(/\b(?:i|we) retirement\b/g,'retirement'))) return 850;
  if (item.key==='creditCardDebt' && /^credit cards?( debt| balance)?$/.test(topic)) return 900;
  if (topic==='tax' && intent==='edit' && item.page==='taxes' && !item.section) return 900;
  if (item.id===destination) return 850;
  // “Social Security” names a section and its usual first question. Lead with the start year.
  const benefits=item.section && !item.key && /(?:^|: )Social Security$/.test(item.section);
  if (exact && !benefits && !item.key && !item.term && !item.question) return 800;
  if (exact && item.question && item.question!=='social') return 800;
  if (item.key==='retirementAge' && /^retirement (age|year|date)$/.test(topic) && intent!=='compare') return 850;
  let score=item.score;
  if (group===intent) score+=160;
  if (group==='help') score-=item.term ? 120 : 45;
  if (item.tab==='strategies' && intent==='compare') score+=150;
  if (item.tab==='years' && intent==='review') score+=85;
  if (item.tab==='stress' && item.stress && intent==='explore') score+=100;
  if (item.tab==='taxReport' && /\btax\b/.test(raw)) score+=65;
  if (item.reportSection && /\b(?:report|print|export)\b/.test(raw)) score+=130;
  if (benefits) score-=120;
  if (item.field) score+=35;
  if (item.key) {
    score+=preferred.has(item.key)?85:36;
    if (item.key==='ssYear' && (!intent || intent==='edit')) score+=175;
    if (item.key==='ssIncome' && social.test(raw)) score+=45;
    if (item.key==='ssAge') score+=15;
    if (item.key==='ssClaimMonth') score+=10;
    if (item.key==='retirementAge' && !intent) score+=85;
    if (words(item.field.label).join(' ')===raw) score+=300;
    if (item.key==='ssClaimMonth' && /\bmonth\b/.test(raw)) score+=95;
    if (item.key==='ssIncome' && /\b(?:benefit|amount|income|payment|estimate|how much)\b/.test(raw)) score+=130;
    if (item.key==='ssAge' && /\bage\b/.test(phrase)) score+=160;
    if (item.key==='medicareStartYear' && /\bwhen\b.*\b(?:go on|join|enroll in|get) medicare\b/.test(raw)) score+=150;
    // “With” and “on” are normally filler words. Here they choose a cost period.
    if (item.key==='healthcarePost65' && !/\b(?:before|until|pre|under)\b/.test(raw) &&
        (/\b(?:on|with|from|at) (?:age )?(?:medicare|65)\b/.test(raw) ||
         (/\bmedicare\b/.test(raw) && /\b(?:premium|healthcare|insurance|spending|costs?|out of pocket|how much|pay)\b/.test(raw)))) score+=95;
    if (item.key.startsWith('hsaQualified') && !/\bhsa\b/.test(raw)) score-=80;
    if (item.key==='useHsaPayments' && !/\bhsa\b.*\boff\b|\b(?:off|disable|stop|skip)\b.*\bhsa\b/.test(raw)) score-=80;
  }
  return score;
}

// Searches such as “taxes in 2045” ask about one projected year.
const yearTopics=[
  [/^tax$/,'taxes'],[/^(?:withdrawal|account|(?:account )?balance|portfolio(?: value)?)$/,'accounts'],
  [/^(?:|income|spending|bill|cash flow|shortfall)$/,'summary'],
];
function projectedYear(query,rows) {
  const row=query.year && rows.find(item=>item.year===Number(query.year));
  if (!row) return null;
  const topic=query.topic.replace(/\b(?:\d{4}|year|in|for|during|of|i|total|projected|what|will|be|are|is|pay)\b/g,' ').replace(/\s+/g,' ').trim();
  const yearTab=yearTopics.find(([pattern])=>pattern.test(topic))?.[1];
  return {first:!!yearTab && (!query.intent || query.intent==='review'),item:{
    id:'projection-year',tab:'years',yearTab:yearTab || 'summary',projectedYear:row.year,
    title:'See '+yearLabel(row.year,row),area:'Year by year › '+YEAR_TABS[yearTab || 'summary'],
    description:'See income, spending, taxes and portfolio value for this year.'}};
}

export function predict(index,text,rows=[]) {
  const query=request(text);
  if (!query.raw) return {results:[]};
  if (query.year && /^(?:year )?\d{4}$/.test(query.topic)) {
    const year=projectedYear(query,rows);
    return {results:year ? [year.item] : []};
  }
  const original=searchDestinations(index,text);
  const extra=query.phrase && query.phrase!==query.raw ? searchDestinations(index,query.phrase) : null;
  const unique=new Map();
  for(const item of [...original.results,...(extra?.results || [])]) {
    // Every setback belongs to the "Market crash & other setbacks" page. Matching
    // that path alone must not suggest unrelated shocks such as a medical bill.
    if (query.crash && item.tab==='stress' && item.stress!=='crash') continue;
    if (!unique.has(item.id)) unique.set(item.id,item);
  }
  if (query.crash) {
    const crash=index.find(({item})=>item.stress==='crash') || index.find(({item})=>item.id==='stress');
    const simulator=index.find(({item})=>item.id==='risk');
    for (const entry of [crash,simulator]) {
      if (entry) unique.set(entry.item.id,{...entry.item,score:0});
    }
  }
  const all=withHelp([...unique.values()],text);
  // Keep general sections available, but avoid two links to the very same field.
  const controls=new Set(all.filter(i=>i.key).map(i=>i.field.control).filter(Boolean));
  const results=all.filter(i=>i.key || !controls.has(i.field?.control))
    .map(item=>({...item,priority:priority(item,query)}))
    .sort((a,b)=>b.priority-a.priority);
  for(const item of results) {
    if (query.year && item.key==='ssYear' && item.birthYear!=null) {
      const age=Number(query.year)-item.birthYear;
      if (age>=62 && age<=70) {
        item.title='Review starting Social Security in '+query.year+' (age '+age+')';
      } else {
        item.note='For '+query.year+', check the start year. Choose a year from '+(item.birthYear+62)+' to '+(item.birthYear+70)+'.';
      }
    }
    if (item.field?.entry!=null && words(item.field.label).join(' ')===query.raw) {
      item.title=item.section;
      item.note=item.field.label;
    }
  }
  const year=projectedYear(query,rows);
  if (year) results.splice(year.first ? 0 : results.length,0,year.item);
  return {results,suggestion:results.length ? undefined : original.suggestion || extra?.suggestion};
}

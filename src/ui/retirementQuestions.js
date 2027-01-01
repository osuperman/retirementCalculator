import { COST_SECTIONS, healthcareSection, healthcareShortcut, pageAction } from './navigation.js';
import { yearInText } from './yearLabels.js';
import { samplePlanAction } from './startPlan.js';
import { computeShortfallInfo, simulatePlan } from '../finance/engine.js';
import { inputError } from '../finance/inputValidation.js';
import { stressedPlan } from './stressModel.js';
import { words } from './plannerSearch.js';

const choices = [
  ['earlier','Can I afford to retire earlier?', 'Compare possible retirement dates and see how much you’d have left.', 'retire early next year sooner age', {tab:'strategies',kind:'retirement'}],
  ['monthly','How much can I spend each month?', 'Try a monthly budget and compare essentials with the things you’d like to do.', 'safe spending allowance income expenses', {tab:'lifestyle'}],
  ['crash','What if the stock market crashes?', 'Choose a loss for your first retirement year. Run the test without changing your plan.', 'market crash losses setback decline', {tab:'stress',stress:'crash'}],
  ['social','When should I start Social Security?', 'Compare starting ages and see how each one affects your portfolio.', 'claim benefits wait delay social security', {tab:'strategies',kind:'social'}],
  ['roth','Would a Roth conversion help me?', 'Compare paying some tax now with leaving the money where it is.', 'convert IRA taxes', {tab:'roth'}],
  ['home','Can I afford another home?', 'Add a property, its mortgage and any rental income to see how your costs change.', 'real estate buy house', {tab:'property'}],
  ['survivor','What if my spouse dies first?', 'See how different levels of spending affect the person who lives longer.', 'widow widower survivor spouse death', {tab:'strategies',kind:'survivor'}],
  ['health','Will I have enough for healthcare?', 'Review your costs before and after Medicare and see what might come out of pocket.', 'medical insurance bills', {tab:'healthReport'}],
  ['legacy','How much could I leave my family?', 'See what could go to your beneficiaries after debts, costs and estimated taxes.', 'children inheritance estate', {tab:'estate'}],
  ['life','What if I live to 100?', 'Try a longer retirement without changing your plan.', 'longevity life expectancy longer retirement age', {tab:'stress',stress:'life'}],
  ['gift','Can I give money to my family now?', 'Try a one-time cash gift and see how it affects your portfolio.', 'gift grandchildren help child afford', {tab:'budget',section:COST_SECTIONS[1]}],
  ['adjust','What could I change to cover a shortfall?', 'Look for small changes to spending or retirement dates that could help cover your bills.', 'run out money savings last', {tab:'decisions',mode:'optimize'}],
  ['dates','What should I do in the next few years?', 'See upcoming milestones and open your checklist for each year.', 'roadmap reminders tasks retirement timeline', {tab:'timeline'}],
  ['order','Which accounts should I use first?', 'Compare withdrawal orders and see how each treats your cash reserve.', 'savings cash withdrawals', {tab:'strategies',kind:'cash'}],
];

export function questionList(couple) {
  return choices.map(([id,title,description,keywords,route])=>{
    if (id==='survivor' && !couple) {
      route={tab:'settings',page:'basics'};
      description='This question needs a two-person plan. Start by reviewing your household in Basics.';
    }
    return {id,title,description,keywords,route};
  });
}

const questionActions = {
  earlier:'Compare retirement ages', monthly:'Review monthly spending', crash:'Test a market loss',
  social:'Compare Social Security ages', roth:'Compare Roth options', home:'Review other properties',
  survivor:'Compare survivor spending', health:'Review healthcare costs', legacy:'Review your estate',
  life:'Test a longer retirement', gift:'Review one-time costs', adjust:'Find changes to try',
  dates:'Open your financial timeline', order:'Compare withdrawal orders',
};

// Keep the guide as a separate keyboard choice. Only a whole question can
// change the first destination. A topic such as “retirement” keeps its matches.
export function questionResults(results,query,{couple,blocked}) {
  const text=words(query).join(' ');
  const match=questionList(couple).find(q=>words(q.title).join(' ')===text);
  if (!match) return results;
  const guide={id:'question-'+match.id,area:'Retirement questions',tool:'questions',
    title:match.title,description:match.description,question:match.id};
  const others=results.filter(item=>item.id!==guide.id);
  if (blocked || (match.id==='survivor' && !couple)) return [guide,...others];
  const task={id:'open-'+match.id,area:'Retirement questions',title:questionActions[match.id],
    description:match.description,...match.route};
  return [task,{...guide,guideFor:task.id,title:'Read the guide',description:match.title},...others];
}

export function questionCatalog(couple) {
  return [
    ...questionList(couple).map(({id,title,description,keywords})=>({
      id:'question-'+id,area:'Retirement questions',title,description,keywords,tool:'questions',question:id,
    })),
    ...[
      ['questions','Retirement questions','Choose a question and find the right tool.','help common questions','Help',['Questions about my retirement']],
      ['reading','Reading preferences','Change text size, contrast, spacing or table detail.','accessibility large fonts high contrast simplify','Help'],
      ['ai','Ask AI about this plan','Review what would be shared before you ask a question.','AI consent privacy','Help',['Ask about this plan']],
      ['changes','Quick edits','Adjust ages, yearly spending or growth rates in your current plan. You can undo these changes.','sliders draft retirement expenses budget','Current plan',['Try changes','What changed and why?','Review or undo edits']],
      ['newYear','Update your plan for the new year','Enter your January 1 balances. The first year, ages and loans move forward together.','january annual yearly update new year roll forward first year start year age birthday balances','Current plan',['Update for the new year']],
      ['save','Save plan','Go to the Save button or check whether your plan is already saved.','save status','Current plan',['Save changes','Save my plan']],
      ['actions','Plan actions','Open Manage plans or create, copy, rename, delete, import or export a plan.','new blank plan save copy restart sample numbers file','Header',
        ['More','Set up a new plan','Save as new','Start over with sample numbers','Rename plan','Delete plan','Import a plan','Export this plan','New blank plan','Save a copy','Restart with sample numbers',samplePlanAction]],
      ['backup','Back up or restore everything','Keep a copy of your saved plans, history and preferences on this device.','backup download recover restore files password','Plan actions'],
      ['coverage','How complete is my plan?','Check for missing amounts and estimates.','plan setup completeness defaults review information','Edit my plan'],
    ].map(([tool,title,description,keywords,area,formerNames])=>({id:'tool-'+tool,area,title,description,keywords,tool,formerNames})),
  ];
}

// One-off illustrations use the same simulator as the active plan. No editor or save operation runs.
export function questionTrial(id,inputs,amount,year,month=1) {
  if (id==='life') {
    const extend = person => ({...person,planThroughAge:Math.max(100,person.planThroughAge)});
    const next = inputs.mode==='couple'
      ? {...inputs,couple:{...inputs.couple,primary:extend(inputs.couple.primary),spouse:extend(inputs.couple.spouse)}}
      : extend(inputs);
    if (JSON.stringify(inputs)===JSON.stringify(next)) throw Error('Your plan already goes through age 100 or beyond. Check the last year in your timeline.');
    const issue=inputError(next);
    if (issue) throw Error(issue);
    const results=simulatePlan(next);
    if (!results.summary.calculationValid || !results.yearlyData.length) throw Error('Check your plan details before trying a longer retirement.');
    return {plan:next,results};
  }
  if (id!=='gift') throw Error('Choose a question to explore.');
  const shared=inputs.mode==='couple'?inputs.couple.shared:inputs;
  if (shared.expenseAmount>0) throw Error('Your plan already includes a one-time expense. To keep it in the comparison, open Spending and review the two amounts together.');
  if (!Number.isSafeInteger(Number(amount)) || Number(amount)<=0) throw Error('Enter the gift in whole dollars, for example 5000.');
  const plan=stressedPlan(inputs,['expense'],{expenseAmount:Number(amount),expenseYear:year});
  const target=plan.mode==='couple'?plan.couple.shared:plan;
  target.expenseMonth=month;
  const issue=inputError(plan);
  if (issue) throw Error(issue);
  const results=simulatePlan(plan);
  const row=results.yearlyData.find(r=>r.year===year);
  if (!results.summary.calculationValid || row?.schedule?.oneTime!==Number(amount))
    throw Error('The plan couldn’t include the gift on this date. Check the dates and any warnings in your plan.');
  return {plan,results};
}

export function trialOutcome(results) {
  const last=results.yearlyData.at(-1);
  const first=computeShortfallInfo(results).firstShortfallYear;
  return first ? 'Your plan first falls short in '+yearInText(first,results)+'.' : 'The plan covers bills through '+yearInText(last.year,last)+'.';
}

const next = {
  plan:['timeline','decisions','reports'],
  decisions:['compare','stress','savedCompare'],
  timeline:['annual','years','snapshots'],
  portfolio:['years','timeline','accounts'],
  years:['timeline','taxReport','reports'],
  lifestyle:['healthReport','guardrails','compare'],
  accounts:['years','taxReport','roth'],
  taxReport:['roth','healthReport','years'],
  healthReport:['healthcare','taxReport','stress'],
  roth:['taxReport','healthReport','savedCompare'],
  annual:['timeline','snapshots','reports'],
  snapshots:['annual','savedCompare','reports'],
  reports:['annual','snapshots','estate'],
  estate:['property','accounts','reports'],
  debts:['budget','property','years'],
  property:['budget','estate','years'],
  center:['savedCompare','forecast','snapshots'],
  savedCompare:['center','decisions','stress'],
  forecast:['stress','risk','savedCompare'],
  stress:['guardrails','risk','decisions'],
  settings:['budget','debts','timeline','accounts'],
  budget:['lifestyle','property','healthReport'],
  guardrails:['lifestyle','stress','risk'],
  compare:['decisions','lifestyle','savedCompare'],
  strategies:['roth','stress','savedCompare'],
  risk:['stress','guardrails','decisions'],
};
export function nextSteps(tab) {
  const targets=next[tab] || [];
  return [...targets,...(tab==='plan'?[]:['plan'])].map(key=>({
    label:key==='healthcare'?healthcareShortcut:pageAction(key),
    route:key==='healthcare'?{tab:'settings',page:'spending',section:healthcareSection}:{tab:key},
  }));
}

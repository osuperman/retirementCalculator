import { reportSections } from './retirementReport.js';
import { studies } from './planning.js';
import { typesFor } from '../finance/accountList.js';
import { accountSections } from './accountSections.js';
import { TIMELINE_SECTIONS, YEAR_TABS, YEAR_TABLES } from './navigation.js';

// Routes switch a view. Anchors only reveal a section and leave its draft alone.
// Conditional sections become available when a calculation or saved item exists.
const anchors = entries => entries.map(([label,anchor,conditional=false,formerNames])=>({label,anchor,conditional,formerNames}));
const choices = (key,entries) => Object.entries(entries).map(([value,label])=>({label,[key]:value}));
export const planExport = {label:'Export this plan',anchor:'#settings-export',conditional:true};
export const rothSteps = {
  compare:'Compare Roth options', edit:'Edit yearly amounts',
  current:'Yearly Roth conversions', review:'How you’d pay the tax',
};
const accountLinks=['individual','shared','primary','spouse'].flatMap(owner=>typesFor(owner).map(type=>({
  label:({primary:'Primary: ',spouse:'Spouse: '}[owner] || '')+type.label,
  formerNames:type.field==='balanceCash' ? ['Cash and bank accounts'] : undefined,
  anchor:'[data-account-group="'+owner+'-'+type.field+'"]', couple:owner!=='individual',
})));
const costs = (views,title) => [
  ...views.map((label,view)=>({label,view})),
  ...anchors([['Annual breakdown','.cost-ledger'],[title,'.cost-review']]),
];
export const pageLinks = {
  plan:[...anchors([['Your outlook','.outlook-main,.phone-answer'],['Explore your portfolio','.projection-view'],
    ['Annual cash flow','.pv-flow,.account-split'],['Key figures','.outlook-metrics'],['Portfolio breakdown','.pv-breakdown'],
    ['Your retirement at a glance','.retirement-brief',true],['Variable returns','.dashboard-tests',false,['Spending and market tests']],
    ['Economic forecasts','.forecast-strip',true],
    ['Everyday spending in retirement','.spending-fold',true],
    ['How expenses are covered','.funding-fold',true],['Withdrawal order by phase','.plan-explanation',false,['Withdrawal strategy']],
    ['Why your portfolio may grow','.portfolio-explanation',true],['How we estimate your results','.estimate-notes',false,['Plan notes']],['Explore the details','.explore-fold']]),planExport],
  decisions:choices('mode',{review:'Your priorities',optimize:'Find the smallest changes',ideas:'Scenario ideas'}),
  timeline:anchors([[TIMELINE_SECTIONS.years,'.tl-strip',false,['All events']],[TIMELINE_SECTIONS.roadmap,'.retirement-roadmap'],
    [TIMELINE_SECTIONS.edit,'.tl-add']]),
  portfolio:anchors([['Where does the money go?','.portfolio-chart .chart-explainer',true],
    ['Balances for the selected year','.portfolio-chart .selected-accounts',true]]),
  years:[...choices('yearTab',YEAR_TABS),...choices('table',YEAR_TABLES).map(link=>({...link,label:'All years: '+link.label}))],
  lifestyle:[
    {label:'Edit categories',anchor:'[data-jump=categories]',budgetPart:'categories',
      formerNames:['Everyday categories','Essentials and extras','Desired','Desired current','Desired budget','Full desired budget','Extras']},
    {label:'Choose what to include',anchor:'[data-jump=level]',budgetPart:'level',
      formerNames:['Change spending level','Spending level','Monthly preview']},
    {label:'Compare in different markets',anchor:'.rb-coverage',conditional:true},
    {label:'Change spending by age',anchor:'[data-jump=phases]',budgetPart:'phases',
      formerNames:['Spending phases','Edit spending phases']},
    {label:'Annual spending by age',anchor:'[data-jump=age-budget]',conditional:true},
    {label:'Test a different budget',anchor:'[data-budget-test]',budgetPart:'test',
      formerNames:['Tested budget','Spending test','Tested spending']},
  ],
  accounts:[{label:accountSections.balances.title,anchor:'.accounts-view',formerNames:['Balances']},...accountLinks,
    {label:'Inheritances and tax settings',anchor:'.accounts-list > .accounts-actions',formerNames:['Other settings']}],
  taxReport:costs(['Total taxes','Retirement tax breakdown','Income and transfers'],'Income that can affect taxes'),
  healthReport:costs(['Health and care costs','Before and after Medicare','Credits and surcharges'],'How you’d pay for care'),
  roth:[
    {label:'Roth options',anchor:'.rx-start',conditional:true},
    {label:rothSteps.edit,mode:'edit',anchor:'.roth-amount-editor',conditional:true,formerNames:['Custom schedule','Roth amounts','Enter my own amounts','Enter yearly amounts']},
    {label:rothSteps.compare,mode:'compare',anchor:'.rx-results',conditional:true,formerNames:['Compare schedules','Roth comparison']},
    ...anchors([[rothSteps.current,'.roth-year-schedule',true,['Yearly transfers']],
      [rothSteps.review,'.rf-review',true,['How to pay the tax','Roth tax payments']],
      ['See all schedules and checks','.rx-all',true,['All options']],['How strategies and checks work','.rx-method',true,['How strategies work']],
      ['Year by year','[data-jump=roth-years]',true],['Test different markets','.rx-markets',true],
      ['Assumptions','.rx-assumptions',true],['Quick guide','.rx-guide > details']]),
  ],
  annual:anchors([['Checklist','.track-checklist'],['Add an action','.track-add'],['Private notes','.track-notes']]),
  snapshots:anchors([['Plan snapshots','.track-snapshots'],['Compare snapshots','.track-compare',true],
    ['Update balances manually','.balance-review',false,['Manual balance update','Record account balances','Update account balances']],
    ['Actual portfolio values','.track-balances']]),
  reports:choices('reportSection',reportSections),
  estate:anchors([['Estate estimate','.estate-view'],['How the estimate was calculated','[data-jump=estate-steps]',false,['Breakdown']],['Beneficiaries','[data-jump=beneficiaries]'],
    ['Keep these assumptions','[data-jump=save-legacy]'],['How the amount changes over time','[data-jump=estate-years]',false,['By year']]]),
  debts:anchors([['Debt summary','[data-jump=summary]'],['Your loans','[data-jump=debts]'],['Compare payoff options','[data-jump=payoff]',true],['Annual schedule','[data-jump=property-years]',true]]),
  property:anchors([['Additional properties','[data-jump=properties]'],['Annual schedule','[data-jump=property-years]',true],['How purchases, loans and rent affect your portfolio','[data-jump=property-method]',false,['How it works']]]),
  center:anchors([['Current plan','.library-heading'],['Saved plans','.library-saved'],['Archived plans','.scenario-library > details',true]]),
  savedCompare:anchors([['Select plans','.cp-view'],['Trade-offs','.comparison-story',true],['Projected outcomes','[aria-label="Plan outcomes"][role=region]',true],
    ['Different settings','.cp-diff',true],['Year by year','.cp-annual',true],['Why ending portfolio values differ','.cp-reasons',true,['Why portfolio values differ']],['Market test','.cp-market',true]]),
  forecast:anchors([['Compare forecasts','.forecast-view'],['How the starting rates differ','.forecast-view > details'],['Assumptions','.forecast-editor']]),
  stress:choices('mode',{setbacks:'Setbacks',limits:'Test a range',sequence:'Return order'}),
  guardrails:anchors([['When to reduce spending','.sg-view'],['Results','.sg-results',true],['Annual spending','.sg-view .option-chart',true],
    ['Use this rule in market simulations','.sg-use',true],['Retirement years','.sg-years',true]]),
  compare:anchors([['Current outlook','.scenario-grid-panel'],['Compare choices','.scenario-grid-panel h3'],['If you change one thing','.scenario-one']]),
  strategies:choices('kind',studies),
  risk:anchors([['Market tests','div.risk-analysis'],['Results','.risk-overview',true],['Portfolio range','.risk-chart',true],
    ['How this test works','.risk-methodology'],['More detailed tests','[data-jump=detailed-tests]'],['Adjust market assumptions','[data-jump=market-assumptions]']]),
};

export function findPageAnchor(selector) {
  return [...document.querySelectorAll('.workspace-content '+selector)].find(element=>!element.closest('[hidden]:not(.list-section), .settings-view.hidden, .plan-report.hidden'));
}

// Keep the selected year and total in view above an open account breakdown.
export function pageAnchorStart(node) {
  return node.matches('.pv-breakdown[open]') ? node.closest('.pv-panel') || node : node;
}

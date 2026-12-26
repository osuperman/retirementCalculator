import { reportSections } from './retirementReport.js';
import { studies } from './planning.js';
import { typesFor } from '../finance/accountList.js';
import { TIMELINE_SECTIONS, YEAR_TABS, YEAR_TABLES } from './navigation.js';

// Routes switch a view. Anchors only reveal a section and leave its draft alone.
// Conditional sections become available when a calculation or saved item exists.
const anchors = entries => entries.map(([label,anchor,conditional=false])=>({label,anchor,conditional}));
const choices = (key,entries) => Object.entries(entries).map(([value,label])=>({label,[key]:value}));
export const planExport = {label:'Export this plan',anchor:'#settings-export',conditional:true};
const accountLinks=['individual','shared','primary','spouse'].flatMap(owner=>typesFor(owner).map(type=>({
  label:({primary:'Primary · ',spouse:'Spouse · '}[owner] || '')+type.label,
  anchor:'[data-account-group="'+owner+'-'+type.field+'"]', couple:owner!=='individual',
})));
const costs = (views,title) => [
  ...views.map((label,view)=>({label,view})),
  ...anchors([['Annual breakdown','.cost-ledger'],[title,'.cost-review']]),
];
export const pageLinks = {
  plan:[...anchors([['Your outlook','.outlook-main'],['Key figures','.outlook-metrics'],['Explore your portfolio','.projection-view'],
    ['Portfolio breakdown','.pv-breakdown'],
    ['Your retirement at a glance','.retirement-brief',true],['Spending and market tests','.dashboard-tests'],
    ['Economic forecasts','.forecast-strip',true],['Portfolio over time','.dashboard-charts > div:first-child'],
    ['Explore the details','.dashboard-charts .explore-details'],['Annual cash flow','.annual-flow-chart'],
    ['How expenses are covered','.dashboard-charts .funding-explanation',true],['Withdrawal strategy','.plan-explanation'],['Plan notes','.report-notes']]),planExport],
  decisions:choices('mode',{review:'Your priorities',optimize:'Find the smallest changes',ideas:'Scenario ideas'}),
  timeline:anchors([[TIMELINE_SECTIONS.years,'.tl-strip'],[TIMELINE_SECTIONS.roadmap,'.retirement-roadmap'],
    [TIMELINE_SECTIONS.edit,'.tl-add'],[TIMELINE_SECTIONS.events,'.tl-events']]),
  years:[...choices('yearTab',YEAR_TABS),...choices('table',YEAR_TABLES).map(link=>({...link,label:'All years · '+link.label}))],
  lifestyle:anchors([['Everyday categories','[data-jump=categories]'],['Monthly preview','[data-jump=apply-budget]'],['Spending phases','[data-jump=phases]'],
    ['Annual spending by age','[data-jump=age-budget]',true],['Compare in different markets','.rb-coverage',true],['Use this budget','[data-jump=apply-budget]']]),
  accounts:[{label:'Balances',anchor:'.accounts-view'},...accountLinks,{label:'Other settings',anchor:'.accounts-view > .accounts-actions'}],
  taxReport:costs(['Total taxes','Retirement tax breakdown','Income and transfers'],'Income that can affect taxes'),
  healthReport:costs(['Health and care costs','Before and after Medicare','Credits and surcharges'],'How you’d pay for care'),
  roth:anchors([['Quick guide','.rx-guide > details'],['Assumptions','.rx-assumptions'],['Custom schedule','.rx-custom'],
    ['Compare schedules','.roth-side'],['All options','.rx-all'],['How strategies work','.rx-method'],['Year by year','[data-jump=roth-years]'],['Test different markets','.rx-markets']]),
  annual:anchors([['Checklist','.track-checklist'],['Add an action','.track-add'],['Private notes','.track-notes']]),
  snapshots:anchors([['Plan snapshots','.track-snapshots'],['Compare snapshots','.track-compare',true],['Actual portfolio values','.track-balances']]),
  reports:choices('reportSection',reportSections),
  estate:anchors([['Estate estimate','.estate-view'],['Breakdown','.estate-highlight + details'],['Beneficiaries','[data-jump=beneficiaries]'],
    ['Save changes','[data-jump=save-legacy]'],['By year','[data-jump=estate-years]']]),
  debts:anchors([['Debt summary','[data-jump=summary]'],['Your loans','[data-jump=debts]'],['Compare payoff options','[data-jump=payoff]',true],['Annual schedule','[data-jump=property-years]',true]]),
  property:anchors([['Additional properties','[data-jump=properties]'],['Annual schedule','[data-jump=property-years]',true],['How it works','.pd-panel > details']]),
  center:anchors([['Current plan','.library-heading'],['Saved plans','.library-saved'],['Archived plans','.scenario-library > details',true]]),
  savedCompare:anchors([['Select plans','.cp-view'],['Trade-offs','.comparison-story',true],['Projected outcomes','[aria-label="Plan outcomes"][role=region]',true],
    ['Settings','.cp-diff',true],['Year by year','.cp-annual',true],['Why portfolio values differ','.cp-reasons',true],['Market test','.cp-market',true]]),
  forecast:anchors([['Compare forecasts','.forecast-view'],['How the starting rates differ','.forecast-view > details'],['Assumptions','.forecast-editor']]),
  stress:choices('mode',{setbacks:'Setbacks',limits:'Test a range',sequence:'Return order'}),
  guardrails:anchors([['When to reduce spending','.sg-view'],['Results','.sg-numbers'],['Annual spending','.sg-view .option-chart'],
    ['Use this rule in market simulations','.sg-use'],['Retirement years','.sg-years']]),
  compare:anchors([['Current outlook','.scenario-grid-panel'],['Change one thing','.scenario-one'],['Compare choices','.scenario-grid-panel h3']]),
  strategies:choices('kind',studies),
  risk:anchors([['Market tests','div.risk-analysis'],['How this test works','.risk-methodology'],['Results','.risk-results',true],
    ['Portfolio range','.risk-chart',true],['More detailed tests','section.risk-analysis > details'],['Market assumptions','section.risk-analysis details details']]),
};

export function findPageAnchor(selector) {
  return [...document.querySelectorAll('.workspace-content '+selector)].find(element=>!element.closest('[hidden], .settings-view.hidden, .plan-report.hidden'));
}

// Keep the selected year and total in view above an open account breakdown.
export function pageAnchorStart(node) {
  return node.matches('.pv-breakdown[open]') ? node.closest('.pv-panel') || node : node;
}

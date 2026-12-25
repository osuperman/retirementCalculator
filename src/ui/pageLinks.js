import { reportSections } from './retirementReport.js';
import { studies } from './planning.js';
import { typesFor } from '../finance/accountList.js';

// Routes switch a view. Anchors only reveal a section and leave its draft alone.
// Conditional sections become available when a calculation or saved item exists.
const anchors = entries => entries.map(([label,anchor,conditional=false])=>({label,anchor,conditional}));
const choices = (key,entries) => Object.entries(entries).map(([value,label])=>({label,[key]:value}));
const accountLinks=['individual','shared','primary','spouse'].flatMap(owner=>typesFor(owner).map(type=>({
  label:({primary:'Primary · ',spouse:'Spouse · '}[owner] || '')+type.label,
  anchor:'[data-account-group="'+owner+'-'+type.field+'"]', couple:owner!=='individual',
})));
const costs = (views,title) => [
  ...views.map((label,view)=>({label,view})),
  ...anchors([['Annual breakdown','.cost-ledger'],[title,'.cost-review']]),
];
export const pageLinks = {
  plan:anchors([['Your outlook','.outlook-main'],['Key figures','.outlook-metrics'],['Explore your portfolio','.projection-view'],
    ['Portfolio breakdown','.pv-breakdown'],
    ['Portfolio over time','.dashboard-charts > div:first-child'],['Annual cash flow','.annual-flow-chart'],
    ['How expenses are covered','.dashboard-charts .funding-explanation',true],['Withdrawal strategy','.plan-explanation'],['Plan notes','.report-notes']]),
  decisions:choices('mode',{review:'Your priorities',optimize:'Find the smallest changes',ideas:'Scenario ideas'}),
  timeline:anchors([['Milestone years','.tl-strip'],['Your roadmap','.retirement-roadmap'],['Edit milestones','.tl-add'],['All events','.tl-view > ol']]),
  years:[...choices('yearTab',{summary:'Year summary',accounts:'Account activity',taxes:'Income and taxes'}),
    {label:'All years',table:'compact'},{label:'Full table',table:'full'}],
  lifestyle:anchors([['Monthly preview','.rb-editor'],['Budget categories','[data-jump=categories]'],['Spending phases','[data-jump=phases]'],
    ['Annual spending','[data-jump=age-budget]'],['Compare in different markets','.rb-coverage'],['Apply budget','[data-jump=apply-budget]']]),
  accounts:[{label:'Balances',anchor:'.accounts-view'},...accountLinks,{label:'Other settings',anchor:'.accounts-view > .accounts-actions'}],
  taxReport:costs(['Total taxes','Retirement tax breakdown','Income and transfers'],'Taxable income'),
  healthReport:costs(['Health and care costs','Before and after Medicare','Credits and surcharges'],'Paying for care'),
  roth:anchors([['Quick guide','.rx-guide'],['Assumptions','.rx-assumptions'],['Custom schedule','.rx-custom'],
    ['Compare schedules','.roth-side'],['All options','.rx-all'],['How strategies work','.rx-method'],['Year by year','[data-jump=roth-years]'],['Test different markets','.rx-markets']]),
  annual:anchors([['Checklist','.track-checklist'],['Add an action','.track-add'],['Private notes','.track-notes']]),
  snapshots:anchors([['Plan snapshots','.track-snapshots'],['Compare snapshots','.track-compare',true],['Recorded balances','.track-balances']]),
  reports:choices('reportSection',reportSections),
  estate:anchors([['Estate estimate','.estate-view'],['Breakdown','.estate-highlight'],['Beneficiaries','[data-jump=beneficiaries]'],
    ['Save changes','[data-jump=save-legacy]'],['By year','[data-jump=estate-years]']]),
  property:anchors([['Properties','[data-jump=properties]'],['Loans','[data-jump=debts]'],['Annual schedule','[data-jump=property-years]',true],['How it works','.pd-panel > details']]),
  center:anchors([['Current plan','.library-heading'],['Saved plans','.library-saved'],['Archived plans','.scenario-library > details',true]]),
  savedCompare:anchors([['Select plans','.cp-view'],['Trade-offs','.comparison-story',true],['Results','.cp-summary',true],
    ['Settings','.cp-diff',true],['Year by year','.cp-annual',true],['Why portfolio values differ','.cp-reasons',true],['Market test','.cp-market',true]]),
  forecast:anchors([['Compare forecasts','.forecast-view'],['How the rates differ','.forecast-view > details'],['Assumptions','.forecast-editor']]),
  stress:choices('mode',{setbacks:'Setbacks',limits:'Test a range',sequence:'Return order'}),
  guardrails:anchors([['Spending rule','.sg-view'],['Results','.sg-numbers'],['Spending chart','.sg-view .option-chart'],
    ['Annual details','.sg-years'],['Save rule','.sg-use']]),
  compare:anchors([['Current outlook','.scenario-grid-panel'],['Change one thing','.scenario-one'],['Compare choices','.scenario-grid-panel h3']]),
  strategies:choices('kind',studies),
  risk:anchors([['Market tests','div.risk-analysis'],['How it works','.risk-methodology'],['Results','.risk-results',true],
    ['Portfolio range','.risk-chart',true],['More detailed tests','section.risk-analysis > details'],['Market assumptions','section.risk-analysis details details']]),
};

export function findPageAnchor(selector) {
  return [...document.querySelectorAll('.workspace-content '+selector)].find(element=>!element.closest('[hidden], .planner-page[hidden]'));
}

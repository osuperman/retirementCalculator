import { COST_SECTIONS, NAV_GROUPS, PAGE_TITLES, SETTINGS_PAGES } from './navigation.js';
import { studies } from './planning.js';
import { stressOptions } from './stressModel.js';
import { reportSections } from './retirementReport.js';

// Search covers actions and reports as well as the places to change inputs.
// The parent area explains why a term can lead to several different results.
const pages = {
  annual: ['Track the tasks for a selected year, add reminders and check off completed actions.',
    'annual review action plan checklist to do tasks goals retirement RMD required distributions Roth conversion Social Security Medicare withdrawals'],
  snapshots: ['Record actual balances, compare plan snapshots and save a past version as a new plan.',
    'financial history tracking progress snapshot portfolio performance actual savings assets milestones records restore backup'],
  reports: ['Choose years and sections to print a retirement report or download a spreadsheet.',
    'customizable reports customize PDF export CSV annual checklist balances cash flow healthcare estate Roth taxes conversions assumptions'],
  estate: ['Estimate what may be left for your beneficiaries after taxes, debts, gifts and costs.',
    'estate planning inheritance legacy heirs charity giving settlement bequest goal home equity beneficiary split deferred tax downside'],
  property: ['Model additional homes, rental income, mortgages and installment loans.',
    'real estate property second house properties debt car auto student loan payment interest payoff amortization sale proceeds rent investment mortgage equity'],
  plan: ['Review your retirement outlook, spending limit and total Roth conversions.',
    'summary dashboard retirement savings final balance year withdrawal rate how much spend afford retirement sustainable safe spending estimated chance success market simulations unpaid bills shortfall legacy'],
  timeline: ['Find milestones such as retirement, Medicare and the first projected Roth conversion.',
    'events dates social security claim pension required withdrawal RMD mortgage payoff home sale death inheritance long term care spending phase'],
  lifestyle: ['Build a monthly budget by age and compare essential and desired spending.',
    'daily living expenses annual lifestyle category discretionary needs wants phases flexible cuts matched markets success probability'],
  accounts: ['Organize account balances by name, institution and owner.',
    'bank opening assets portfolio cash savings taxable brokerage employer workplace 401k 403b traditional IRA Roth IRA Roth 401k HSA credit card debt reconcile'],
  roth: ['Compare Roth conversion schedules, tax costs and estimated after-tax portfolio values.',
    'Roth explorer traditional IRA 401k move transfer optimizer strategy schedule conversion ladder annual target tax bracket IRMAA Medicare surcharge ACA Marketplace subsidy RMD required withdrawals break even cash reserve spending limit matched markets'],
  decisions: ['Review retirement choices and compare their effects on your plan.',
    'retirement decision center personalized coaching guidance review priorities recommendations tradeoffs age retire early Social Security claiming spending savings budget goals'],
  guardrails: ['Explore when to adjust spending as your portfolio changes.',
    'spending guardrails flexible spending cuts portfolio withdrawal rates market decline budget essential discretionary triggers trigger threshold protection rules'],
  center: ['Open, copy, rename or archive saved plans and choose a protected base.',
    'scenario library duplicate edit restore notes manage working plan save as new baseline compare versions'],
  savedCompare: ['Compare two to four plans using the same simulated markets.',
    'side by side scenarios differences year by year savings retirement age spending taxes healthcare withdrawals portfolio matched simulations unpaid bills'],
  forecast: ['Try different investment returns, inflation rates and Social Security increases.',
    'economic assumptions conservative optimistic expected custom growth before after retirement rates cash interest healthcare costs COLA home appreciation property value'],
  stress: ['Test a market drop, high inflation, longer retirement or unexpected bills.',
    'stress testing laboratory scenario combined shocks crash decline weak returns medical healthcare inflation Social Security benefit cut long term care unexpected one time cost emergency longevity life expectancy'],
  compare: ['See how changing your retirement age or spending affects your portfolio.',
    'what if retire early earlier later compare budget annual expenses years working how much afford retirement'],
  risk: ['Test how often your money lasts in simulated and past markets.',
    'Monte Carlo probability success historical returns stock bond volatility asset allocation inflation cash correlation seed market risk sequence decline crash longevity legacy goals flexible spending essential cuts shortfall detailed tests medical costs care Social Security'],
};

const costs = [
  ['Enter mortgage, home expenses and expected proceeds from a sale.',
    'house housing loan payments interest rate balance payoff term months property school tax insurance HOA condo fees repairs maintenance selling proceeds move downsize'],
  ['Set health cost inflation, long-term care and a large one-time expense.',
    'medical healthcare expenses nursing home assisted living LTC big purchase emergency bill'],
  ['Set a move date, state tax rate, withholding and IRA donations.',
    'relocation New York destination income tax qualified charitable distributions QCD gifts charity RMD required withdrawals'],
  ['Set fees and the stock allocation for each account, including Roth accounts.',
    'investment expense ratio stock bond mix portfolio allocation brokerage workplace employer 401k traditional IRA Roth IRA HSA'],
  ['Check which workplace contributions, employer matches and HSA contributions count.',
    'annual savings limits 401k 403b contributions applied'],
  ['Follow income, bills, taxes and withdrawals needed each month.',
    'monthly cash flow salary paycheck take home pay mortgage home sale credit card debt interest giving QCD inheritance'],
];

const strategyTopics = {
  retirement: ['Compare retirement ages and years of work.', 'what if retire early earliest soon afford retirement date age legacy goals'],
  social: ['Compare claiming ages and the effect on your ending portfolio value.', 'social security claim start age benefit timing'],
  roth: ['Test yearly Roth conversion amounts before Social Security starts.', 'Roth IRA 401k traditional transfers income tax strategy after tax savings'],
  cash: ['Compare withdrawal orders and keeping cash in reserve.', 'cash first last brokerage spending sequence proportional reserve strategy'],
  spending: ['Test essential spending and cuts after a market loss.', 'flexible spending guardrails discretionary budget decline crash stress test'],
  pension: ['Compare yearly pension payments with a lump sum.', 'employer retirement income annuity rollover traditional IRA'],
  harvest: ['Estimate the tax reduction from selling an investment at a loss.', 'tax loss harvesting capital gains deduction carryover carryforward wash sale brokerage'],
  survivor: ['Test household spending after one spouse dies.', 'surviving spouse death widow widower survivor benefits retirement accounts'],
};

const yearDetails = {
  summary: ['Summary', 'See money in, bills due and the closing portfolio value in a selected year.',
    'annual cash flow income spending taxes shortfall gap unpaid bills balance portfolio composition'],
  accounts: ['Accounts', 'Trace withdrawals, Roth conversions and ending balances for a year.',
    'funding order account transfers cash brokerage employer workplace 401k 403b traditional IRA Roth 401k HSA SEPP QCD charity credit card debt surplus investment spending cut'],
  taxes: ['Income and taxes', 'Check pay, benefits, taxes, penalties and Medicare charges for a year.',
    'salary wages part time pension Social Security spending payroll FICA federal state capital gains net investment income MAGI RMD required distributions ACA marketplace subsidy IRMAA Medicare surcharge HSA SEPP'],
};

const reports = {
  taxReport: [
    ['Total taxes', 'Compare projected income tax, penalties and payroll taxes by year.', 'tax dashboard employee FICA salary working years'],
    ['Retirement tax breakdown', 'Review federal, state and investment taxes in retirement.', 'ordinary income capital gains net investment NIIT tax penalties recapture'],
    ['Income and transfers', 'See Roth conversions, required withdrawals and taxable Social Security together.', 'Roth IRA RMD inherited distributions modified adjusted gross income MAGI'],
  ],
  healthReport: [
    ['Health and care costs', 'Review medical expenses and long-term care by year.', 'healthcare dashboard insurance premiums net medical bills LTC'],
    ['Before and after Medicare', 'Compare scheduled healthcare costs around Medicare enrollment.', 'health insurance premiums age 65 pre Medicare post Medicare coverage'],
    ['Credits and surcharges', 'Check help with premiums, extra Medicare charges and HSA payments.', 'ACA Marketplace subsidy health insurance IRMAA surcharge HSA qualified withdrawals'],
  ],
};

const pay = 'salary wages paycheck part time work retirement month Social Security claim age annual benefits full retirement age FRA';
const pension = 'pension income annual increase COLA cost of living start age New York exemption';
const debt = 'cash HYSA taxable brokerage basis credit card debt APR interest rate payment';
const retirementAccounts = 'employer retirement account 401k 403b traditional IRA Roth IRA contributions basis HSA health savings account';
const workplace = 'annual contributions yearly savings employer match 401k 403b HSA';
const personalTax = 'Roth IRA first contribution year past conversions five year rule employer Roth 401k basis catch up HSA medical coverage insurance premiums payroll COBRA Medicare enrollment Social Security birth claim month earnings test withheld SEPP fixed early payments penalty 72t';
const householdTax = 'ACA Marketplace subsidy eligibility health insurance silver plan benchmark premium IRMAA Medicare surcharge MAGI income history filing status adjustment dividends interest yield survivor spending';
const health = 'healthcare medical expenses before after 65 Medicare insurance annual cost';

// Named sections follow the person's current display name. Keep the suffix
// separate so names containing punctuation still resolve to the right topic.
const personal = {
  ages: ['basics', 'Set a name, current age, retirement age and planning horizon.', 'life expectancy longevity end age retirement date'],
  'accounts and yearly contributions': ['savings', 'Enter retirement account balances, Roth contributions and workplace contributions.', retirementAccounts+' '+workplace],
  income: ['income', 'Set pay, retirement month, Social Security and pension details.', pay+' '+pension],
  'healthcare costs': ['spending', 'Set yearly healthcare costs before and after age 65.', health],
  'required withdrawals and Roth conversions': ['taxes', 'Set the RMD start age and annual Roth conversions.', 'required minimum distributions IRA 401k move money manual schedule transfer'],
};

const individual = {
  'Your ages': ['basics', 'Set your current age, retirement age and how long to plan for.', 'life expectancy longevity end age horizon retirement date'],
  'What you have now': ['savings', 'Enter balances, Roth IRA contributions, brokerage basis and debt.', debt+' '+retirementAccounts],
  'Contributions while you work': ['savings', 'Set workplace contributions, employer match and HSA contributions.', workplace],
  Income: ['income', 'Enter salary, retirement month, part-time pay and Social Security.', pay],
  'Pension (if you have one)': ['income', 'Set the amount, starting age and yearly increase.', pension],
  'Moving money to a Roth IRA': ['taxes', 'Set yearly Roth conversion amounts or compare strategies.', '401k traditional IRA transfer manual schedule automatic optimizer tax bracket retirement'],
  'Advanced tax settings': ['taxes', 'Review required withdrawals, household size and early payments.', 'RMD required minimum distribution start age dependents tax return SEPP 72t Medicare IRMAA MAGI'],
  'Tax and account details': ['taxes', 'Review past Roth conversions, HSA, Medicare and Marketplace coverage.', personalTax+' '+householdTax+' inherited New York'],
  'Inherited retirement account': ['special', 'Enter an inherited account and its payout rules.', 'inheritance beneficiary IRA 403b nonqualified annuity contract after tax basis death RMD distributions deadline withdrawal fees BCO'],
};

const joint = {
  'What you have together': ['savings', 'Enter shared cash, brokerage balances and credit card debt.', debt],
  'Your tax return': ['taxes', 'Enter how many people are on your joint return.', 'dependents household size Marketplace health insurance'],
  'Household: Tax and account details': ['taxes', 'Set Marketplace premiums, Medicare income history and survivor spending.', householdTax+' qualifying surviving spouse'],
  ...Object.fromEntries(['Primary','Spouse'].map(owner=>[owner+': Tax and account details',
    ['taxes', 'Review past Roth conversions, HSA, Medicare and survivor benefits.', personalTax+' death year inheritance pension survivor benefits spouse']])),
};

function settingsTopics(couple) {
  const topics = {
    'Who this plan is for': ['basics', couple ? 'Switch between individual and married plans.' : 'Choose a household type and filing status.', 'single married joint MFJ couple spouse partner individual mode'],
    'Year your plan starts': ['basics', 'Set the first calendar year of the projection.', 'start date base year'],
    'Growth and inflation': ['basics', 'Set investment returns, cash interest and inflation.', 'assumptions growth rate before after retirement rising prices'],
    'When to spend your cash': ['savings', 'Choose a withdrawal order and minimum cash reserve.', 'cash strategy first last proportional floor emergency savings'],
    'Additional contributions and account rules': ['savings', 'Set annual Roth IRA, traditional IRA and brokerage contributions.', 'IRA eligibility after tax basis contribution growth limits reinvest surplus SEPP interest rate RMD pension tax exemption'+(couple?' step up beneficiary spouse inheritance':' inherited beneficiary')],
    'Working budget': ['spending', 'Enter expenses before retirement and how pay covers bills.', 'working years salary leftover pay living costs savings'],
    'Spending in retirement': ['spending', couple ? 'Set the annual household lifestyle budget.' : 'Set your annual lifestyle budget and healthcare costs.', 'retirement expenses base spending'+(couple?'':' '+health)],
    'Market ups and downs': ['special', 'Set volatility, brokerage tax drag and flexible spending.', 'investment swings risk market loss cut spending after bad year portfolio'],
    'Possible spending and Social Security cuts': ['special', 'Set spending cuts after losses or a reduction in benefits.', 'flexible spending guardrails trigger drop Social Security cut year'],
    'Possible inheritance': ['special', 'Enter how much cash you expect to inherit and when.', 'windfall gift inheritance amount year'],
    'Privacy and calculator test': ['special', 'Review browser storage or run the built-in calculation checks.', 'self test diagnostics privacy data backup'],
    ...(couple ? joint : individual),
  };
  if (couple) {
    for (const name of ['Primary','Spouse']) {
      for (const [suffix,topic] of Object.entries(personal)) topics[name+': '+suffix]=topic;
    }
  }
  return topics;
}

export function searchCatalog({sections=[],couple=false,inputs}={}) {
  const entries=[];
  entries.push(
    {id:'portfolio-breakdown',tab:'plan',anchor:'.pv-breakdown',area:PAGE_TITLES.plan,title:'Portfolio breakdown',
      description:'See your projected year-end portfolio value by account type, less remaining credit card debt.',
      keywords:'savings balance cash investments summary portfolio value withdrawals home sale net proceeds deposit'},
    {id:'optimizer',tab:'decisions',mode:'optimize',area:PAGE_TITLES.decisions,title:'Find the smallest changes',
      description:'Test retirement dates, Social Security and spending against a portfolio goal.',keywords:'minimum change plan optimization optimizer delay work longer shortfall fix unpaid bills cuts'},
    {id:'ideas',tab:'decisions',mode:'ideas',area:PAGE_TITLES.decisions,title:'Scenario ideas',
      description:'Compare changes to your open plan before saving a copy.',keywords:'suggestions alternatives proposals what if scenarios'},
    {id:'sequence',tab:'stress',mode:'sequence',area:PAGE_TITLES.stress,title:'Order of returns',
      description:'Compare different sequences of returns in early retirement.',keywords:'custom sequence risk market crash first years returns laboratory'},
    {id:'limits',tab:'stress',mode:'limits',area:PAGE_TITLES.stress,title:'Sensitivity tests',
      description:'Test a range of setbacks to see when your plan might first fall short.',keywords:'stress limit threshold severity sensitivity range laboratory'},
  );
  if (inputs) {
    for (const {id,name,note,fields,disabled} of stressOptions(inputs)) {
      if (!disabled) entries.push({id:'stress-'+id,tab:'stress',stress:id,area:PAGE_TITLES.stress,
        title:name,description:note,keywords:fields.map(f=>f.label).join(' ')});
    }
  }
  const areas=Object.fromEntries(NAV_GROUPS.flatMap(([group,links])=>links.map(([id])=>[id,group])));
  for (const [tab,[description,keywords]] of Object.entries(pages)) {
    if (!PAGE_TITLES[tab]) continue;
    let terms=keywords;
    if (!couple && tab==='accounts') terms+=' inherited retirement account';
    if (couple && tab==='timeline') terms+=' spouse';
    entries.push({id:tab,tab,title:tab==='roth'?'Roth Explorer':PAGE_TITLES[tab],area:areas[tab],description,keywords:terms});
  }
  for (const [reportSection,title] of Object.entries(reportSections)) {
    const keywords={taxes:'Roth RMD withdrawals',health:'medical Medicare insurance HSA',assets:'portfolio value savings balances home sale',spending:'withdrawals expenses income shortfall home sale net proceeds deposit',estate:'inheritance giving home sale',property:'mortgage loan home sale net proceeds',timeline:'home sale',outlook:'home sale'};
    entries.push({id:'report-'+reportSection,tab:'reports',reportSection,title,area:PAGE_TITLES.reports,
      description:'Open this section and include it in your report.',keywords:'print export PDF CSV '+(keywords[reportSection] || '')});
  }
  for (const [tab,views] of Object.entries(reports)) {
    views.forEach(([title,description,keywords],view)=>{
      entries.push({id:tab+'-'+view,tab,view,title,area:PAGE_TITLES[tab],description,keywords});
    });
  }
  for (const [yearTab,[title,description,keywords]] of Object.entries(yearDetails)) {
    entries.push({id:'years-'+yearTab,tab:'years',yearTab,title,area:PAGE_TITLES.years,description,
      keywords:keywords+(!couple && yearTab!=='summary'?' inherited IRA':'')});
  }
  for (const [kind,title] of Object.entries(studies)) {
    if (!couple && kind==='survivor') continue;
    const [description,keywords]=strategyTopics[kind];
    entries.push({id:'strategies-'+kind,tab:'strategies',kind,title,area:PAGE_TITLES.strategies,description,keywords});
  }
  COST_SECTIONS.forEach((title,index)=>{
    const [description,keywords]=costs[index];
    entries.push({id:'budget-'+index,tab:'budget',section:title,title,area:PAGE_TITLES.budget,description,keywords});
  });

  // Prefer mounted sections. They reflect renamed people and hide settings
  // that no longer apply, such as a working budget after retirement.
  const topics=settingsTopics(couple);
  const live=sections.length ? sections : Object.entries(topics).map(([title,[page]])=>({page,title}));
  // The two sets of person sections appear in primary, spouse order.
  // Keep "spouse" searchable even when a person's name replaces it.
  const ownerTopics=new Set();
  for (const [page,area,detail] of SETTINGS_PAGES) {
    const onPage=live.filter(item=>item.page===page);
    if (!onPage.some(item=>item.title===area)) {
      entries.push({id:'settings-'+page,tab:'settings',page,title:area,area:PAGE_TITLES.settings,description:detail,keywords:page==='savings'?'plan setup savings accounts portfolio':'plan setup'});
    }
    onPage.forEach(({title},index)=>{
      const suffix=title.slice(title.lastIndexOf(': ')+2);
      const topic=Object.hasOwn(topics,title) ? topics[title]
        : couple && title.includes(': ') && Object.hasOwn(personal,suffix) ? personal[suffix] : null;
      const [,description,keywords]=topic ?? [page,detail,''];
      let owner='';
      if (couple && Object.hasOwn(personal,suffix) && title.includes(': ')) {
        owner=ownerTopics.has(suffix) || title.startsWith('Spouse: ') ? ' spouse' : ' primary';
        ownerTopics.add(suffix);
      }
      entries.push({id:'settings-'+page+'-'+index,tab:'settings',page,section:title,title,
        area:title===area ? PAGE_TITLES.settings : area,description,keywords:keywords+owner});
    });
  }
  entries.push({id:'history',tab:'history',title:'Things to check',area:PAGE_TITLES.settings,
    description:'Review missing details and assumptions behind the projection.',keywords:'warnings notices financial notes blocked errors fixes'});
  return entries;
}

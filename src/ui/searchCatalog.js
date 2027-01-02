import { COST_SECTIONS, spendingSections, workingSection, projectionStartSection, rothSettingsTitle, healthcareSection, healthcareHeading, healthcareHelpSection, healthcareShortcut, lowerFirst, taxSections,
  NAV_GROUPS, PAGE_TITLES, SETTINGS_PAGES, YEAR_TABS } from './navigation.js';
import { accountSections } from './accountSections.js';
import { studies } from './planning.js';
import { stressOptions } from './stressModel.js';
import { reportSections } from './retirementReport.js';
import { pageLinks } from './pageLinks.js';
import { sectionHint } from './sectionHints.js';
import { fieldLabel } from '../finance/fieldLabels.js';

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
  debts: ['Enter a combined credit card balance or individual loans and cards. Compare payoff dates and interest.',
    'student loan parent PLUS car payment auto lease credit card medical HELOC variable rate personal installment debt snowball avalanche 401k repayment forgiveness alimony child support'],
  property: ['Model additional homes, rental income and mortgages. Review loan payments in the annual schedule.',
    'real estate property second house properties debt car auto student loan payment interest payoff amortization sale proceeds rent investment mortgage equity'],
  plan: ['Review your retirement outlook, spending limit and total Roth conversions.',
    'summary dashboard retirement savings final balance year withdrawal rate how much spend afford retirement sustainable safe spending estimated chance success market simulations unpaid bills shortfall legacy inheritance'],
  timeline: ['Find milestones such as retirement, Medicare and the first projected Roth conversion.',
    'events dates social security claim pension required withdrawal RMD mortgage payoff home sale death inheritance long term care spending phase preview a travel budget one-time cost gift or property'],
  portfolio: ['See how much you could have in each account at the end of every year.',
    'portfolio chart investments savings projected account balances year-end growth withdrawals spending milestones'],
  years: ['Follow income, withdrawals and taxes for one year or compare all years.',
    'yearly details annual table schedule projections'],
  lifestyle: ['Enter everyday spending by category and age. Decide whether to include extras.',
    'retirement budget groceries travel utilities daily living expenses annual lifestyle category discretionary needs wants phases flexible cuts matched markets success probability'],
  accounts: ['Review balances by account and open the matching entry to edit it.',
    'bank opening assets portfolio cash savings taxable brokerage employer workplace 401k 403b traditional IRA Roth IRA Roth 401k HSA credit card debt reconcile'],
  taxReport: ['Review the tax bills projected for each year of your plan.',
    'taxes projection dashboard breakdown annual income tax'],
  healthReport: ['Review projected costs before and after Medicare starts, including long-term care.',
    'healthcare medical insurance premiums credits surcharges by year annual projection dashboard'],
  roth: ['Enter an amount or compare Roth conversions by year. See how your plan could pay the tax.',
    'Roth explorer traditional IRA 401k move transfer optimizer strategy schedule conversion ladder annual target tax bracket IRMAA Medicare surcharge ACA Marketplace subsidy RMD required withdrawals break even cash reserve spending limit matched markets'],
  decisions: ['Find priorities and small adjustments that could cover a shortfall.',
    'retirement decision center personalized coaching guidance review priorities recommendations tradeoffs age retire early Social Security claiming spending savings budget goals'],
  strategies: ['Compare one decision at a time, such as when to start Social Security.',
    'alternatives strategy improvements options retirement choices'],
  guardrails: ['Explore when to adjust spending as your portfolio changes.',
    'spending guardrails flexible spending cuts portfolio withdrawal rates market decline budget essential discretionary triggers trigger threshold protection rules'],
  center: ['Open, copy, rename or archive saved plans and choose a protected base.',
    'scenario library duplicate edit restore notes manage working plan save as new baseline compare versions'],
  savedCompare: ['Compare two to four plans using the same simulated markets.',
    'side by side scenarios differences year by year savings retirement age spending taxes healthcare withdrawals portfolio matched simulations unpaid bills'],
  forecast: ['Preview different rates of return and inflation. Save a copy to keep a forecast.',
    'economic assumptions conservative optimistic expected custom growth before after retirement rates cash interest healthcare costs COLA home appreciation property value'],
  stress: ['Choose one loss or combine setbacks. Running a test leaves your plan unchanged.',
    'stress testing laboratory scenario combined shocks crash decline weak returns medical healthcare inflation Social Security benefit cut long term care unexpected one time cost emergency longevity life expectancy'],
  compare: ['Compare retirement dates and budgets in a grid without changing your plan.',
    'what if retire early earlier later compare budget annual expenses years working how much afford retirement'],
  risk: ['Run many possible markets or review past downturns. See how often your money lasts.',
    'Monte Carlo probability success historical returns stock bond volatility asset allocation inflation cash correlation seed market risk sequence decline crash longevity legacy goals flexible spending essential cuts shortfall detailed tests medical costs care Social Security'],
};

// Keep old labels searchable without duplicating destinations or displaying retired menu names.
const formerNames = {
  plan:['Full outlook','See your results','Return to Summary','Review your plan','Your results','Plan summary','Return to plan summary','Return to my summary'],
  portfolio:['View portfolio by account','Portfolio by account','Account balances over time','Summary: Portfolio over time'],
  'settings-basics':['Your information','Your finances','Set up your plan','Edit my plan'],
  'settings-savings':['Balances and contributions'],
  'settings-taxes':['Taxes and health','Tax & health settings','Tax & HSA settings'],
  'settings-special':['Special situations'],
  debts:['Debts & Loans'],
  'budget-0':['Your home'],
  accounts:['Accounts','Review balances'],
  decisions:['Retirement decision center','More planning tools'],
  annual:['Annual action plan','Manage retirement','Annual actions'],
  taxReport:['Tax dashboard','Retirement planning','Projected tax bills'],
  healthReport:['Healthcare'],
  roth:['Roth explorer'],
  reports:['Retirement reports','Customize report','Save as PDF'],
  estate:['Estate and legacy'],
  center:['Scenario center','Scenarios','Plan picker','Switch plans','Manage my saved plans'],
  savedCompare:['Compare saved plans','Compare saved alternatives'],
  history:['Review details','Review entries'],
  forecast:['Economic forecasts','Forecast picker','Switch forecasts'],
  stress:['Stress tests','Stress test'],
  guardrails:['Spending guardrails'],
  compare:['Retire sooner or spend more'],
  strategies:['Ways to improve your plan'],
  risk:['What if markets fall?'],
  'strategies-cash':['Which accounts to use first'],
  'strategies-roth':['Moving money to a Roth'],
  sequence:['Order of returns'],
  limits:['Sensitivity tests'],
};

const costs = [
  ['Enter home expenses, mortgage payments, expected sale proceeds, apartment rent and yearly rent increases.',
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
  ['See the years your home sale, move, care and one-time costs happen.',
    'dates when milestones schedule mortgage payoff rent timeline'],
];

const strategyTopics = {
  retirement: ['Compare retirement ages and years of work.', 'what if retire early earliest soon afford retirement date age legacy goals'],
  social: ['Compare claiming ages and the effect on your ending portfolio value.', 'social security claim start age benefit timing'],
  roth: ['Test yearly Roth conversion amounts before Social Security starts.', 'Roth IRA 401k traditional transfers income tax strategy after tax savings'],
  cash: ['Compare withdrawal orders and see how each treats your cash reserve.', 'cash first last brokerage spending sequence proportional reserve strategy'],
  spending: ['Test essential spending and cuts after a market loss.', 'flexible spending guardrails discretionary budget decline crash stress test'],
  pension: ['Compare yearly pension payments with a lump sum.', 'employer retirement income annuity rollover traditional IRA'],
  harvest: ['Estimate the tax reduction from selling an investment at a loss.', 'tax loss harvesting capital gains deduction carryover carryforward wash sale brokerage'],
  survivor: ['Test household spending after one spouse dies.', 'surviving spouse death widow widower survivor benefits retirement accounts'],
};

const yearDetails = {
  summary: [YEAR_TABS.summary, 'See where the money comes from, what it pays for and your year-end portfolio value.',
    'money in money out annual cash flow income spending taxes shortfall gap unpaid bills balance portfolio composition cash HYSA savings withdrawals taxable brokerage account sales selling investments inheritance'],
  accounts: [YEAR_TABS.accounts, 'See projected withdrawals by account, Roth conversions and ending balances for a year.',
    'funding order account transfers cash HYSA taxable brokerage sales selling investments employer workplace 401k 403b traditional IRA Roth 401k HSA SEPP QCD charity credit card debt surplus investment spending cut account decisions why these accounts how expenses are covered'],
  taxes: [YEAR_TABS.taxes, 'Check pay, benefits, taxes, penalties and Medicare charges for a year.',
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
    ['Before and after Medicare', 'Compare scheduled healthcare costs around Medicare enrollment.', 'health insurance premiums age 65 pre Medicare post Medicare coverage dashboard expenses'],
    ['Credits and surcharges', 'Check Marketplace premium assistance, Medicare surcharges and qualified HSA withdrawals.', 'ACA Marketplace subsidy health insurance IRMAA surcharge extra Medicare charges HSA qualified withdrawals payments'],
  ],
};

const pay = 'salary wages paycheck part time work retirement month income';
const benefits = 'Social Security claim age annual benefits full retirement age FRA SS income';
const pension = 'pension income annual increase COLA cost of living start age New York exemption';
const debt = 'cash HYSA taxable brokerage basis';
const retirementAccounts = 'employer retirement account 401k 403b traditional IRA Roth IRA contributions basis HSA health savings account';
const workplace = 'annual contributions yearly savings employer match 401k 403b HSA';
const additional = 'Roth IRA traditional IRA eligibility after tax basis contribution growth limits SEPP interest rate RMD pension tax exemption beneficiary';
const surplus = 'reinvest surplus leftover money tax rules limits';
const householdTax = 'IRMAA Medicare surcharge MAGI income history filing status adjustment dividends interest yield survivor spending';
const health = 'health insurance medical expenses pre post after age 65 enrollment date start month year annual premium out of pocket COBRA Medigap';

// These read the same for one person and for each person in a couple.
const people = {
  [accountSections.retirement.title]: ['savings', accountSections.retirement.description, retirementAccounts+' organize add account list accounts by name Roth workplace'],
  [accountSections.workplace.title]: ['savings', accountSections.workplace.description, workplace],
  [accountSections.additional.title]: ['savings', accountSections.additional.description, additional],
  [taxSections.accounts]: ['taxes', 'Enter Roth start years, past Roth moves, work plan details and fixed early payments.', 'tax and account details Roth IRA first contribution year past conversions five year rule employer Roth 401k basis catch up SEPP fixed early payments penalty 72t inherited New York'],
  [taxSections.hsa]: ['taxes', 'Choose your HSA health plan and how many months you can contribute.', 'tax and account details medical coverage high deductible self only family payroll health savings account'],
  [taxSections.benefits]: ['taxes', 'Enter your birth month, the month benefits start and pay while you collect.', 'tax and account details birth claim month earnings test withheld spousal benefit monthly pay work'],
};

// Named sections follow the person's current display name. Keep the suffix
// separate so names containing punctuation still resolve to the right topic.
const personal = {
  ages: ['basics', 'Set a name, current age, retirement age and planning horizon.', 'life expectancy longevity end age retirement date'],
  ...Object.fromEntries(Object.entries(people).map(([title,topic])=>[lowerFirst(title),topic])),
  [lowerFirst(taxSections.survivor)]: ['taxes', 'Set survivor benefits or see what happens if this person dies in a certain year.', 'tax and account details death year inheritance pension survivor benefits spouse widow'],
  pay: ['income', 'Enter salary, retirement month and part-time pay.', pay],
  'Social Security': ['income', 'Enter the yearly benefit and the age it starts.', benefits],
  pension: ['income', 'Set the amount, starting age and yearly increase.', pension],
  'required withdrawals and Roth conversions': ['taxes', 'Set the RMD start age and annual Roth conversions.', 'required minimum distributions IRA 401k move money manual schedule transfer Roth conversion settings moving money to a Roth IRA'],
};

const individual = {
  'Your ages': ['basics', 'Set your current age, retirement age and how long to plan for.', 'life expectancy longevity end age horizon retirement date'],
  [accountSections.cash.title]: ['savings', accountSections.cash.description, debt+' organize add account list accounts by name'],
  ...people,
  Pay: ['income', 'Enter salary, retirement month and part-time pay.', pay],
  'Social Security': ['income', 'Enter your yearly benefit and the age you start.', benefits],
  'Pension (if you have one)': ['income', 'Set the amount, starting age and yearly increase.', pension],
  [rothSettingsTitle]: ['taxes', 'Set yearly Roth conversion amounts or compare strategies.', '401k traditional IRA transfer manual schedule automatic optimizer tax bracket retirement'],
  'Advanced tax settings': ['taxes', 'Review required withdrawals, household size and early payments.', 'RMD required minimum distribution start age dependents tax return SEPP 72t Medicare IRMAA MAGI'],
  [taxSections.medicare]: ['taxes', 'Enter brokerage income and the past income Medicare uses.', 'tax and account details '+householdTax],
};

const joint = {
  'Pay available for household bills': ['spending', 'Set how much pay goes toward household bills after one of you retires.', 'working budget spouse salary paycheck income expenses retirement'],
  [accountSections.cash.title]: ['savings', accountSections.cash.description, debt+' organize add account list accounts by name institution'],
  [accountSections.extra.title]: ['savings', accountSections.extra.description, surplus+' step up basis'],
  'Your tax return': ['taxes', 'Enter how many people are on your joint return.', 'dependents household size Marketplace health insurance'],
  [taxSections.medicare]: ['taxes', 'Enter brokerage income and the past income Medicare uses.', 'tax and account details household '+householdTax+' qualifying surviving spouse'],
};

function settingsTopics(couple) {
  const topics = {
    'Who this plan is for': ['basics', couple ? 'Switch between individual and married plans.' : 'Choose a household type and filing status.', 'single married joint MFJ couple spouse partner individual mode'],
    [projectionStartSection]: ['basics', 'Choose the year whose January 1 balances start your income and spending projections.', 'year your plan starts start date base year opening balances'],
    'Growth and inflation': ['basics', 'Set investment returns, cash interest and inflation.', 'assumptions growth rate before after retirement rising prices'],
    [accountSections.reserve.title]: ['savings', 'To set a cash reserve, choose any withdrawal order except “Use cash first”.', 'cash you want to keep untouched minimum amount strategy first last proportional floor emergency savings fund buffer cushion last resort keep on hand use a bit from each account which money should we use first'],
    [workingSection]: ['spending', 'Enter everyday costs and include insurance under “Healthcare while working”.', 'working budget years salary leftover pay living costs savings medical expenses pre retirement health insurance premiums'],
    [healthcareSection]: ['spending', 'Enter yearly costs before and after Medicare starts.', health+' setup settings requirements needs'+(couple?' primary spouse':'')],
    [healthcareHelpSection]: ['spending', 'Set your Medicare start date, HSA payments and Marketplace premium assistance.', 'Medicare enrollment date start month year ACA Marketplace assistance subsidy eligibility Silver plan benchmark HSA payments health insurance'+(couple?' primary spouse':'')],
    ...(couple ? {'Surviving spouse':['spending','Replace household expenses after one spouse dies.','retirement budget survivor everyday spending']} : {}),
    'Market ups and downs': ['special', 'Set volatility, brokerage tax drag and flexible spending.', 'investment swings risk market loss cut spending after bad year portfolio'],
    'Possible spending and Social Security cuts': ['special', 'Set spending cuts after losses or a reduction in benefits.', 'flexible spending guardrails trigger drop Social Security cut year'],
    'Inheritances': ['special', 'Add an inheritance or choose whether to include it in calculations.', 'windfall gift inheritance amount year house rental home sale inherited investment cash property stocks retirement accounts count this inheritance in my plan include exclude calculations'],
    'Inherited retirement account / BCO': ['special', 'Choose a Beneficiary Continuation Option (BCO) and check payment deadlines.', 'inheritance beneficiary IRA 403b nonqualified annuity contract after tax basis death RMD distributions deadline withdrawal fees BCO'],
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

export function searchCatalog({sections=[],couple=false,inputs,hasAnchor=()=>false}={}) {
  const timelineDescriptions={
    '.tl-strip':'See every milestone in order and change dates for individual events.',
    '.retirement-roadmap':'See the next 12 months, three years or five years of milestones and reminders.',
    '.tl-add':'Plan a move, home sale, inheritance or large expense.',
  };
  const entries=pageLinks.timeline.map(({anchor,label,formerNames})=>({
    id:'timeline-'+anchor.slice(1),tab:'timeline',anchor,area:PAGE_TITLES.timeline,title:label,
    description:timelineDescriptions[anchor],keywords:'milestones dates events',formerNames,
  }));
  entries.push(
    {id:'portfolio-breakdown',tab:'plan',anchor:'.pv-breakdown',area:PAGE_TITLES.plan,title:'Portfolio breakdown',
      description:'See your projected year-end portfolio value by account type, less remaining credit card debt.',
      keywords:'savings balance cash investments summary portfolio value withdrawals home sale net proceeds deposit pre-tax workplace plans 401k 401(k) 403b 403(b) Roth accounts traditional IRAs'},
    {id:'optimizer',tab:'decisions',mode:'optimize',area:PAGE_TITLES.decisions,title:'Find the smallest changes',
      description:'Test retirement dates, Social Security and spending against a portfolio goal.',keywords:'minimum change plan optimization optimizer delay work longer shortfall fix unpaid bills cuts'},
    {id:'ideas',tab:'decisions',mode:'ideas',area:PAGE_TITLES.decisions,title:'Scenario ideas',
      description:'Compare changes to your current plan before saving a copy.',keywords:'suggestions alternatives proposals what if scenarios'},
    {id:'priorities',tab:'decisions',mode:'review',area:PAGE_TITLES.decisions,title:'Your priorities',
      description:sectionHint('decisions','Your priorities'),keywords:'priorities recommendations'},
    {id:'setbacks',tab:'stress',mode:'setbacks',area:PAGE_TITLES.stress,title:'Setbacks',
      description:sectionHint('stress','Setbacks'),keywords:'stress tests'},
    {id:'sequence',tab:'stress',mode:'sequence',area:PAGE_TITLES.stress,title:'Return order',
      description:'Compare different sequences of returns in early retirement.',keywords:'custom sequence risk market crash first years returns laboratory'},
    {id:'limits',tab:'stress',mode:'limits',area:PAGE_TITLES.stress,title:'Test a range',
      description:'Test a range of setbacks to see when your plan might first fall short.',keywords:'stress limit threshold severity sensitivity range laboratory'},
  );
  for (const {label,table} of pageLinks.years) {
    if (table) entries.push({id:'years-'+table,tab:'years',table,area:PAGE_TITLES.years,title:label,
      description:sectionHint('years',label),keywords:'annual table year by year'});
  }
  if (inputs) {
    for (const {id,name,note,fields,disabled} of stressOptions(inputs)) {
      if (!disabled) entries.push({id:'stress-'+id,tab:'stress',stress:id,area:PAGE_TITLES.stress,
        title:name,description:id==='crash'?'Choose a loss for the first retirement year. Your plan stays unchanged.':note,
        keywords:fields.map(f=>f.label).join(' ')+(id==='crash'?' market crash crashes stock drop falls setback':'')});
    }
  }
  const areas=Object.fromEntries(NAV_GROUPS.flatMap(([group,links])=>links.map(([id])=>[id,group])));
  for (const [tab,[description,keywords]] of Object.entries(pages)) {
    if (!PAGE_TITLES[tab]) continue;
    let terms=keywords;
    if (!couple && tab==='accounts') terms+=' inherited retirement account';
    if (couple && tab==='timeline') terms+=' spouse';
    entries.push({id:tab,tab,title:PAGE_TITLES[tab],area:spendingSections[tab]?'Spending':areas[tab],description,keywords:terms,
      alias:tab==='lifestyle'?'Retirement budget':tab==='property'?'Property and debt':undefined});
  }
  // Index direct links to disclosures too, using the same destinations as the menu.
  for (const [tab,links] of Object.entries(pageLinks)) {
    // Opening guardrails creates a preview, unless a pending edit or error hides it.
    // Check the whole workspace because a draft can stay mounted behind another page.
    const canPreviewRule=tab==='guardrails' && hasAnchor('.workspace-main:not(:has(.sg-note))');
    links.forEach(({label,anchor,conditional,couple:joint,formerNames,mode,budgetPart},index)=>{
      if (!anchor || label===PAGE_TITLES[tab] || (joint!=null && joint!==couple) ||
        entries.some(item=>item.tab===tab && item.anchor===anchor)) return;
      // The Roth editor and comparison also open directly before their sections mount.
      const available=!conditional || canPreviewRule || hasAnchor(anchor);
      if (!available && !mode) return;
      // Use a single result per budget section. Search focuses its first field or explanation.
      if (budgetPart) {
        entries.push({id:'everyday-'+budgetPart,tab,budgetPart,title:label,area:'Spending › Everyday costs',
          description:sectionHint(tab,label),formerNames,keywords:'retirement spending '+label,
          action:budgetPart==='test'?'Explain':'Edit'});
        return;
      }
      entries.push({id:tab+'-link-'+index,tab,mode,anchor:available ? anchor : undefined,title:label,area:PAGE_TITLES[tab],
        description:sectionHint(tab,label),keywords:label,formerNames,
        alias:tab==='accounts' && label===fieldLabel('balanceTaxable') ? 'Taxable brokerage' : undefined});
    });
  }
  entries.push({id:'decision-summary',tab:'reports',reportRange:{decision:true},title:'Decision summary',
    area:PAGE_TITLES.reports,description:'Review two plans side by side on one printed page.',
    keywords:'comparison household private decision summary report print one page'});
  for (const [reportSection,title] of Object.entries(reportSections)) {
    const keywords={taxes:'Roth RMD withdrawals',health:'medical Medicare insurance HSA',assets:'portfolio value savings balances home sale inheritance',spending:'withdrawals expenses income shortfall home sale net proceeds deposit inheritance',estate:'inheritance giving home sale',property:'mortgage loan home sale net proceeds',timeline:'home sale inheritance',outlook:'home sale inheritance'};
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
    entries.push({id:'budget-'+index,tab:'budget',section:title,title,area:'Spending',description,keywords,
      ...(index===5 ? {action:'View'} : {})});
  });
  for (const [monthTopic,title,description,formerNames] of [
    ['bills','Monthly bills','See what makes up the bills for a month and change the contributing expenses.',['Bills','View breakdown','Bills breakdown']],
    ['tax','Set aside for tax','See when tax is set aside and review withholding.',['Tax set aside','Quarterly tax']],
    ['withdrawal','Withdrawal needed','See how bills, taxes and income affect the amount needed from savings.',['Withdrawal needed']],
    ['running','Total so far','Review the running total since January, including any surplus.',['Total so far']],
    ['income','Monthly income','Check income sources and start dates for a month.',['Income by month']],
  ]) entries.push({id:'monthly-'+monthTopic,monthTopic,tab:'budget',section:COST_SECTIONS[5],title,
    area:'Spending › Monthly budget',action:['bills','income'].includes(monthTopic)?'View':'Explain',description,formerNames,
    keywords:'calendar '+monthTopic});
  for (const [budgetPart,title,description,formerNames,action='Edit'] of [
    ['current','Everyday budget in your plan','Change the annual amount or the categories your plan uses.',['Current budget','Edit spending','Annual amount','Everyday spending in retirement']],
    ['essential','Essentials only','Review essential expenses by category.',['Essentials','Edit essentials']],
    ['units','Enter amounts','Choose whether to enter category amounts per month or per year.',['Per month','Per year','Monthly amounts','Yearly amounts']],
    ['draft','Review budget draft','Review changes before applying them or start a draft in Edit categories.',['Apply budget','Use this budget','Fix budget draft']],
    ['how','How the test works','See which assumptions the spending test uses.',['How the spending test works'],'Explain'],
    ['travel','Preview extra travel','See how extra travel could affect your plan before deciding whether to add it.',['Travel preview'],'View'],
  ]) entries.push({id:'everyday-'+budgetPart,budgetPart,tab:'lifestyle',area:'Spending › Everyday costs',
    title,description,formerNames,keywords:'retirement spending '+title,action});
  entries.push({id:'everyday-try',budgetPart:'try',tab:'compare',area:PAGE_TITLES.compare,title:'Try another amount',
    description:'Compare a different spending amount with your current plan.',keywords:'retirement everyday spending budget'});

  // Prefer mounted sections. They reflect renamed people and hide settings
  // that no longer apply, such as a working budget after retirement.
  const topics=settingsTopics(couple);
  const live=sections.length ? sections : Object.entries(topics).map(([title,[page]])=>({page,title}));
  // The two sets of person sections appear in primary, spouse order.
  // Keep "spouse" searchable even when a person's name replaces it.
  const ownerTopics=new Set();
  for (const [page,area,detail] of SETTINGS_PAGES) {
    const onPage=live.filter(item=>item.page===page && !COST_SECTIONS.includes(item.title) && !Object.values(spendingSections).includes(item.title));
    if (!onPage.some(item=>item.title===area)) {
      entries.push({id:'settings-'+page,tab:'settings',page,
        title:area,
        area:page==='savings'?PAGE_TITLES.accounts:PAGE_TITLES.settings,
        description:detail,keywords:page==='savings'?'plan setup savings accounts portfolio':'plan setup'});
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
      const healthcare=title===healthcareSection;
      const previous=title===projectionStartSection ? 'Year your plan starts'
        : title===rothSettingsTitle ? 'Moving money to a Roth IRA'
        : page==='savings' && Object.values(accountSections).find(section=>section.formerNames && lowerFirst(section.title)===lowerFirst(suffix))?.formerNames;
      entries.push({id:'settings-'+page+'-'+index,tab:'settings',page,section:title,title:healthcare?healthcareShortcut:title,
        area:title===area ? PAGE_TITLES.settings : area,description,keywords:keywords+owner,
        formerNames:healthcare?[healthcareSection,healthcareHeading,'Healthcare costs','Healthcare before and after Medicare']:previous ? [].concat(previous) : undefined,
        alias:title===workingSection?'Working budget':undefined});
      if (healthcare) entries.push({
        id:'healthcare-example',tab:'settings',page,section:title,anchor:'.healthcare-example',
        title:'How do I estimate a full year?',area:area+' › '+healthcareHeading,
        description:'See an example of yearly healthcare costs and how we split the year when Medicare starts.',
        keywords:'example calculate include health insurance monthly premiums before after Medicare out of pocket copays deductible annual',
      });
    });
  }
  entries.push({id:'history',tab:'history',title:'Things to check',area:'Current plan',
    description:'See which items need attention. Follow a link to the field or year you want to review.',
    formerNames:['Review item','Review items','Items to review','Item to review'],
    keywords:'warnings notices missing details assumptions financial notes blocked errors must fix fixes'});
  return entries.map(entry=>formerNames[entry.id] ? {...entry,formerNames:formerNames[entry.id]} : entry);
}

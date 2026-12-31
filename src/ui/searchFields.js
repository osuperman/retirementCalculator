import { fieldLabel } from '../finance/fieldLabels.js';
import { PROJECTION_START_YEAR, fmtMoneyFull } from '../finance/engine.js';
import { PAGE_TITLES, SETTINGS_PAGES, healthcareSection, healthcareHeading } from './navigation.js';
import { healthcareCaptions, healthcareDates, medicareDate, monthNames } from './healthcareDates.js';
import { yearLabel } from './yearLabels.js';
import { forecastRates } from './forecasts.js';

const previewFields=new Set([...forecastRates.map(([key])=>key),'netProceeds']);
const healthCosts='health insurance coverage premium medical expenses monthly annual bills out of pocket copays deductibles prescriptions drugs';
const medicareTiming='enrollment sign up date coverage start switch join';

// Action, extra search terms, display unit. Untagged controls are still
// searchable by their actual labels through the section catalog.
const fields = {
  ssYear:['Change when Social Security starts','start year date claim collect begin draw benefit timing','ssAge'],
  ssAge:['Change your Social Security start age','claim collect begin benefit timing','age'],
  ssIncome:['Change your Social Security benefit at full retirement age','amount estimate check payment income benefit annual statement fra','annual'],
  ssClaimMonth:['Change your Social Security start month','claim collect calendar date','month'],
  ssCola:['Adjust the annual Social Security increase','cola growth inflation','percent'],
  ssReductionRate:['Change the Social Security cut','reduce reduction benefit','percent'],
  ssReductionYear:['Change the year of a Social Security cut','reduce reduction benefit','year'],
  ssBirthMonth:['Change your birth month','birthday social security','month'],
  ssFirstEligibleMonth:['First month you can get Social Security','eligible eligibility','month'],
  survivorSsAnnual:['Change survivor benefits','social security amount annual survivor','annual'],
  survivorSsAge:['Change the survivor benefit start age','social security claim','age'],
  currentAge:['Change your current age','age now','age'],
  retirementAge:['Change your retirement age','stop working retirement date year','age'],
  retirementMonth:['Change your retirement month','retirement date stop working','month'],
  planThroughAge:['Change the age your plan ends','life expectancy longevity horizon final age','age'],
  projectionStartYear:['Change the first year of your projection','year your plan starts base start date January 1 opening balances','year'],
  salaryIncome:['Change your yearly salary','salary income job gross wages pay','annual'],
  partTimeIncome:['Change part-time pay','income salary amount','annual'],
  partTimeYears:['Change how long you work part time','duration','years'],
  pensionStartAge:['Change when your pension starts','start age date year collect begin','age'],
  pensionIncome:['Change your pension amount','income payment yearly annual benefit','annual'],
  pensionCola:['Adjust your yearly pension increase','cola inflation','percent'],
  medicareStartYear:['Change your Medicare start year',medicareTiming+' age','year'],
  medicareStartMonth:['Change your Medicare start month',medicareTiming,'month'],
  healthcarePre65:['Change yearly healthcare costs before Medicare',healthCosts+' pre under age 65 until start bridge gap private COBRA Marketplace','annual'],
  healthcarePost65:['Change yearly healthcare costs after Medicare starts',healthCosts+' with post over age 65 start enrollment part B C D supplemental Medigap Advantage','annual'],
  useAcaSubsidyEstimate:['Estimate Marketplace premium assistance','health insurance healthcare subsidy subsidies help paying credit tax household before 65','toggle'],
  acaAnnualPremium:['Change your Marketplace premium','insurance healthcare yearly price of your health plan before any help full','annual'],
  acaBenchmarkPremium:['Change the Marketplace benchmark premium','second cheapest Silver plan insurance price','annual'],
  acaCoverageMonths:['Change months of Marketplace coverage','insurance','months'],
  acaCoverageYear:['Change the year for partial Marketplace coverage','insurance','year'],
  useHsaPayments:['Turn HSA payments on or off','health savings account use skip stop disable','toggle'],
  hsaQualifiedExpenses:['Change HSA payments for medical bills','qualified expenses eligible costs limits','annual'],
  hsaQualifiedPremiums:['Change HSA payments for insurance premiums','qualified eligible costs limits','annual'],
  rmdStartAge:['Change when required withdrawals start','rmd start year date distribution','age'],
  contrib401k:['Change yearly workplace contributions','401k 403b contribution work retirement','annual'],
  contribMatch:['Change your employer match','401k company contribution','annual'],
  contribHsa:['Change yearly HSA contributions','health savings contribution','annual'],
  contribTradIra:['Change traditional IRA contributions','yearly deposit','annual'],
  contribRothIra:['Change Roth IRA contributions','yearly deposit','annual'],
  contribTaxable:['Change brokerage contributions','taxable yearly deposit','annual'],
  balance401k:['Change the pre-tax workplace balance','401k 403b balance account','money'],
  balanceRoth401k:['Change the Roth workplace balance','401k 403b balance account','money'],
  balanceTradIra:['Change the traditional IRA balance','ira account','money'],
  balanceRoth:['Change the Roth IRA balance','ira account','money'],
  balanceCash:['Change cash and savings balances','bank checking hysa account','money'],
  balanceTaxable:['Change the brokerage balance','taxable investment account','money'],
  taxableBasisPct:['Change the brokerage cost basis percentage','brokerage percentage money put in percent','percent'],
  balanceHsa:['Change the HSA balance','health savings account','money'],
  conversionBridge:['Change Roth conversions through age 59','start amount annual retirement','annual'],
  conversionMid:['Change Roth conversions from age 60 to 64','amount annual','annual'],
  conversionFinal:['Change Roth conversions from 65 until Social Security starts','amount annual','annual'],
  creditCardDebt:['Change your combined credit card balance','credit cards debt amount','money'],
  creditCardApr:['Change your credit card interest rate','card apr','percent'],
  debtAnnualPayment:['Change your yearly credit card payment','credit card debt payoff','annual'],
  cashStrategy:['Choose the withdrawal order','when to spend your cash which money should we use first cash withdrawal strategy order of withdrawals proportional withdrawals use a bit from each account','choice'],
  cashReserveFloor:['Change your cash reserve','cash floor minimum emergency fund buffer cushion amount cash you want to keep untouched keep some cash untouched','money'],
  inflation:['Change the inflation rate','prices growth cost of living','percent'],
  healthInflation:['Change healthcare inflation','medical health costs rise rate','percent'],
  preReturn:['Change growth before retirement','investment returns rate growth','percent'],
  postReturn:['Change growth after retirement','investment returns rate growth','percent'],
  cashReturn:['Change the interest rate on cash','interest on cash and bank accounts savings yield','percent'],
  mortgageBalance:['Change your mortgage balance','home loan remaining principal owe','money'],
  mortgageApr:['Change your mortgage interest rate','home loan apr','percent'],
  mortgageMonths:['Change your remaining mortgage payments','mortgage term months left','months'],
  monthlyRent:['Change monthly rent','apartment housing','monthly'],
  saleYear:['Change your home sale year','sell house date move','year'],
  netProceeds:['Change what you keep from your home sale','sell house proceeds deposit net','money'],
  expenseAmount:['Change a one-time cost','expense bill large purchase amount','money'],
  expenseYear:['Change the year of a one-time cost','expense bill large purchase date','year'],
  moveYear:['Change when you move','state relocation date','year'],
  careYear:['Change when long-term care starts','start age date year nursing home','year'],
  careCost:['Change the cost of long-term care','nursing home amount','annual'],
  investmentFee:['Change the annual investment fee','portfolio expense ratio','percent'],
  withholding:['Change your yearly tax withholding','payment withheld','annual'],
  inheritanceYear:['Change when you receive an inheritance','date year inherit','date'],
  inheritanceAmount:['Change an inheritance amount','cash value receive inherit','money'],
};
const byLabel=new Map(Object.keys(fields).map(key=>[fieldLabel(key),key]));
for (const [label,key] of [
  ['Social Security annual increase (COLA)','ssCola'],['First month you are retired (1–12)','retirementMonth'],
  ['Your 401(k) contributions per year','contrib401k'],['Which money should we use first?','cashStrategy'],
  ['Cash you want to keep untouched','cashReserveFloor'],['Cut to Social Security (%)','ssReductionRate'],
  ['Card payment per year','debtAnnualPayment'],
  ['Each year from retirement through age 59','conversionBridge'],['Each year from age 60 to 64','conversionMid'],
  ['Each year from 65 until Social Security starts','conversionFinal'],
  ['Date you receive it','inheritanceYear'],['Cash after costs and taxes','inheritanceAmount'],
  ['Value when received','inheritanceAmount'],['Value at the start of the plan','inheritanceAmount'],
]) byLabel.set(label,key);

// Read label copy, never free-text answers, notes or amounts. Keep a direct
// reference to each mounted control even when two people have the same name.
export function fieldLabels() {
  const labels=new Map();
  for (const label of document.querySelectorAll('[data-settings-page] [data-settings-title] label')) {
    const control=label.control;
    if (!control || control.matches(':disabled,[type=hidden]')) continue;
    const section=label.closest('[data-settings-title]');
    const title=section.dataset.settingsTitle;
    const copy=label.cloneNode(true);
    copy.querySelectorAll('input,select,textarea,button,svg,output,small,[role=button],[role=tooltip],[role=status],[aria-hidden=true]').forEach(node=>node.remove());
    const text=copy.textContent.replace(/\s+/g,' ').trim();
    if (!text || text.length>130) continue;
    const page=section.closest('[data-settings-page]').dataset.settingsPage;
    const owner=label.closest('[data-review-owner]')?.dataset.reviewOwner || section.dataset.searchOwner;
    const balance=label.closest('[data-balance]');
    const entry=label.closest('[data-inheritance-index]')?.dataset.inheritanceIndex;
    // An explained field keeps its icon beside the label, inside a shared box.
    const box=label.closest('.help-field') ?? label;
    let element=label;
    while (!element.contains(control)) element=element.parentElement;
    const key=label.dataset.searchKey || label.dataset.costField ||
      (balance && control.type==='number' ? balance.dataset.reviewField : box.dataset.reviewField) ||
      byLabel.get(text) || (text.endsWith(' contributions per year') && page==='savings' ? 'contrib401k' : null);
    if (!labels.has(title)) labels.set(title,[]);
    labels.get(title).push({label:text,key,owner,page,entry,control,element});
  }
  return labels;
}

const pages=Object.fromEntries(SETTINGS_PAGES.map(([key,title])=>[key,title]));

function fieldValue(field, format, person, inputs, start) {
  const {key,control,entry}=field;
  const value=entry!=null ? control?.value : person[key];
  if (format==='choice') return control?.selectedOptions[0]?.textContent;
  if (format==='date') return value ? yearLabel(Number(value.slice(0,4)),inputs) : 'Date not entered';
  if ((key==='ssCola' || key==='healthInflation') && value==null) return 'Follows inflation';
  if (key==='medicareStartYear') {
    if (value==null && !Number.isInteger(person.currentAge)) return 'Default, age 65';
    const {year,month}=medicareDate(person,start);
    if (monthNames[month-1] && Number.isInteger(year) && year>=1900) {
      return monthNames[month-1]+' '+yearLabel(year,inputs)+(value==null?' (default year)':'');
    }
  }
  if (format==='toggle') return value ? 'On' : 'Off';
  if (key==='salaryIncome' && !value && !person.salaryConfirmed) return 'Salary not entered';
  if (field.page==='spending' && format==='annual' && value===0 && control?.value==='') return 'Not entered';
  if (format==='age' || format==='ssAge') {
    const age=format==='ssAge' ? person.ssAge : value;
    if (!Number.isInteger(age) || !Number.isInteger(person.currentAge)) return;
    return yearLabel(start-person.currentAge+age,inputs);
  }
  if (value==null || value==='' || !Number.isFinite(Number(value))) return;
  if (format==='year') return value>=1900 ? yearLabel(value,inputs) : undefined;
  if (format==='month') return monthNames[value-1];
  if (format==='percent') return Number((value*100).toFixed(6))+'%';
  if (format==='months' || format==='years') return value+' '+(value===1?format.slice(0,-1):format);
  return fmtMoneyFull(Number(value))+(format==='annual'?' a year':format==='monthly'?' a month':'');
}

export function fieldDestinations(labels, inputs, preview) {
  const couple=inputs.mode==='couple';
  const shared=couple ? inputs.couple.shared : inputs;
  const start=shared.projectionStartYear ?? PROJECTION_START_YEAR;
  const actions=[];
  const coverage=new Map();
  for (const [section,items] of labels) {
    for (const field of items) {
      const {key,page,entry}=field;
      if (!Object.hasOwn(fields,key)) continue;
      const owner=couple ? field.owner || 'shared' : 'individual';
      const person=couple ? inputs.couple[owner] : inputs;
      if (!person) continue;
      const named=owner==='primary' || owner==='spouse';
      const role=owner==='primary' ? 'Primary' : 'Spouse';
      const name=named ? person.name || role : '';
      const same=named && inputs.couple.primary.name===inputs.couple.spouse.name;
      const who=same && person.name ? name+' ('+role+')' : name;
      const [action,aliases,format]=fields[key];
      const heading=section===healthcareSection ? healthcareHeading : section;
      const path=pages[page]===section || section.startsWith(name+': ') ? PAGE_TITLES.settings+' › '+pages[page] : pages[page]+' › '+heading;
      const suffix=entry!=null ? ', Inheritance '+(Number(entry)+1) : '';
      const listed=field.control?.closest('[data-balance] fieldset');
      const account=listed && [...listed.parentElement.querySelectorAll('fieldset')].indexOf(listed)+1;
      const title=listed ? action+': Account '+account : action;
      const value=listed ? (field.control.value ? fmtMoneyFull(Number(field.control.value)) : undefined)
        : fieldValue(field,format,person,inputs,start);
      const current=preview && previewFields.has(key) && !named
        ? fieldValue(field,format,couple ? preview.plan.couple.shared : preview.plan,preview.plan,start)
        : null;
      const birthYear=Number.isInteger(person.currentAge) ? start-person.currentAge : null;
      const missingPension=key==='pensionIncome' && !items.some(f=>f.key==='pensionStartAge');
      if ((key==='healthcarePre65' || key==='healthcarePost65') && !coverage.has(owner)) {
        coverage.set(owner,healthcareCaptions(healthcareDates(inputs,person)));
      }
      actions.push({id:'field-'+actions.length,tab:'settings',page,section,field,key,owner,who,
        title, area:path+suffix, value, description:field.label,birthYear,
        preview:preview && current!==null ? {name:preview.name,current:current ?? 'Not entered'} : undefined,
        note:missingPension ? 'Enter a pension amount to set the start age.'
          : key==='ssYear' && !person.ssIncome ? 'Enter a yearly benefit in Income to include payments in your plan.' : coverage.get(owner)?.[key],
        keywords:[aliases,missingPension?'start age year date':'',fieldLabel(key),name,owner].join(' ')});
    }
  }
  return actions;
}

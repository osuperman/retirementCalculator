import { afterTaxWealth } from './accountRules.js';

// All amounts are entered in today's dollars. Rates are in percentage points,
// as in the Roth explorer. This layer reads completed projections only.
export function estateDefaults() {
  return { target:0, homeValue:0, homeGrowth:0, exitRate:22, costs:0,
    feeRate:0, charity:0, shock:20, beneficiaries:[] };
}

export function estateError(settings) {
  if (settings == null) return null;
  if (typeof settings!=='object' || Array.isArray(settings)) return 'Check the estate assumptions.';
  for (const key of ['target','homeValue','costs','charity']) {
    const amount=settings[key];
    if (!Number.isFinite(amount) || amount<0 || amount>1e12)
      return 'Enter an amount between $0 and $1 trillion for the estate assumptions.';
  }
  for (const key of ['exitRate','feeRate','shock','homeGrowth']) {
    const value=settings[key];
    if (!Number.isFinite(value) || value<(key==='homeGrowth'?-100:0) || value>100)
      return key==='homeGrowth' ? 'Enter a home growth rate from −100% to 100%.' : 'Enter a percentage from 0 to 100.';
  }
  const list=settings.beneficiaries;
  if (!Array.isArray(list) || list.length>50) return 'Enter up to 50 beneficiaries.';
  const names=new Set();
  let total=0;
  for (const row of list) {
    if (typeof row?.label!=='string' || !row.label.trim() || row.label.length>60)
      return 'Give each beneficiary a nickname of up to 60 characters.';
    const key=row.label.trim().toLowerCase();
    if (names.has(key)) return 'Use a different nickname for each beneficiary.';
    names.add(key);
    if (!Number.isFinite(row.percent) || row.percent<=0 || row.percent>100)
      return 'Each beneficiary needs a positive share up to 100%.';
    total+=row.percent;
  }
  if (total>100+1e-8) return 'Beneficiary shares cannot add up to more than 100%.';
  return null;
}

function household(inputs) {
  return inputs.mode==='couple' ? inputs.couple.shared : inputs;
}

export function setEstate(inputs,settings) {
  const issue=estateError(settings);
  if (issue) throw Error(issue);
  const updated={...household(inputs)};
  if (settings==null) delete updated.estatePlan;
  else updated.estatePlan={...settings,beneficiaries:settings.beneficiaries.map(b=>({...b,label:b.label.trim()}))};
  return inputs.mode==='couple' ? {...inputs,couple:{...inputs.couple,shared:updated}} : updated;
}

function estateYear(plan,row,settings,years,real,funded) {
  // The portfolio already nets credit card debt. A home sale also already
  // credits cash, so never add a second sale or retain the sold home.
  const growth=(1+plan.inflation)**years;
  const divisor=real ? growth : 1;
  const index=growth/divisor;
  const sold=plan.saleYear>0 && row.year>=plan.saleYear;
  const homeValue=sold?0:settings.homeValue*(1+settings.homeGrowth/100)**years/divisor;
  const mortgage=sold?0:(row.schedule?.mortgageBalance ?? 0)/divisor;
  const homeEquity=homeValue-mortgage;
  const additional=row.schedule?.additional;
  const otherEquity=((additional?.equity ?? 0)+(row.schedule?.bequests?.property ?? 0))/divisor;
  const otherDebt=(additional?.debtBalance ?? 0)/divisor;
  const target=settings.target*index;
  const requestedGift=settings.charity*index;
  const portfolio=row.total/divisor;
  const netPortfolio=afterTaxWealth(row,settings.exitRate,0,row.year)/divisor;
  function distribute(afterTax) {
    const beforeCosts=afterTax + homeEquity + otherEquity - otherDebt;
    const costs=settings.costs*index + Math.max(0,beforeCosts)*settings.feeRate/100;
    const net=beforeCosts-costs;
    const charity=Math.min(requestedGift,Math.max(0,net));
    return { costs, net, charity, available:Math.max(0,net-charity) };
  }
  const {costs,net,charity,available}=distribute(netPortfolio);
  const allocations=settings.beneficiaries.map(({label,percent})=>({label,percent,amount:available*(percent/100)}));
  const unallocated=Math.max(0,available-allocations.reduce((sum,r)=>sum+r.amount,0));

  // A single decline in noncash financial assets at the selected date.
  // Basis, outstanding loans, real estate and prior cash flows are fixed.
  const stressed={...row};
  for (const key of ['taxable','k401','tradIra','inherited','roth','hsa']) {
    const loss=(row[key] ?? 0)*settings.shock/100;
    stressed[key]=(row[key] ?? 0)-loss;
    stressed.total-=loss;
  }
  for (const key of ['iraOwners','inheritedContracts']) {
    if (row[key]) stressed[key] = row[key].map(item => ({
      ...item, balance: item.balance * (1 - settings.shock / 100),
    }));
  }
  const downside=distribute(afterTaxWealth(stressed,settings.exitRate,0,row.year)/divisor);
  const meets=result=>funded && result.net>=0 && result.charity>=requestedGift && result.available>=target;
  return {
    year:row.year,age:row.age,spouseAge:row.spouseAge,portfolio,deferredTax:portfolio-netPortfolio,
    homeValue,mortgage,homeEquity,otherEquity,otherDebt,net,costs,requestedGift,charity,
    available,target,margin:available-target,unallocated,allocations,goalsMet:meets({net,charity,available}),
    funded,downside:downside.available,downsideGift:downside.charity,downsideMet:meets(downside),
  };
}

export function estateReport(inputs,results,real=true) {
  const plan=household(inputs);
  const settings=plan.estatePlan ?? estateDefaults();
  const source=results?.yearlyData;
  if (!source?.length || !results.summary?.calculationValid || estateError(settings)) return null;
  const rows=source.map(row=>estateYear(plan,row,settings,row.year-source[0].year+1,real,!results.summary.depleted));
  if (rows.some(row=>!Number.isFinite(row.net) || !Number.isFinite(row.downside) || !Number.isFinite(row.target))) return null;
  return {configured:plan.estatePlan!=null,rows,last:rows.at(-1),settings};
}

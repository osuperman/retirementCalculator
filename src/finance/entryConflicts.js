import {categoryConflict,categoryName,entryName} from './spendingCategories.js';
import {migrateCashInheritance} from './inheritances.js';
import {accountListError,accountSum,typesFor} from './accountList.js';

export const isCard = row => row.kind==='Credit card' ||
  ((!row.kind || row.kind==='Other') && /creditcard/.test(entryName(row.name)));

export function debtConflict(plan, data=plan.propertyDebt) {
  if (!data) return null;
  const names=new Set();
  for (const property of data.properties) {
    const name=entryName(property.name);
    if (names.has(name)) return 'Use a different name for each property.';
    if (/^(main|primary)(home|house|residence)$/.test(name))
      return 'Enter your main home under “Home, mortgage and rent”. Use this list for additional properties.';
    names.add(name);
  }
  const loans=new Set();
  for (const loan of data.debts) {
    const name=entryName(loan.name);
    if (loans.has(name)) return 'Use one entry for “'+loan.name+'”. Give separate loans different names.';
    loans.add(name);
    if (plan.creditCardDebt>0 && isCard(loan))
      return 'Your plan already uses a combined credit card balance. Clear it before listing cards individually, or remove the individual cards.';
    if (!loan.kind || loan.kind==='Other') {
      if (categoryName(loan.name) || /^(healthcare|insurance|healthinsurance|medicare|longtermcare|propertytax(es)?|homeinsurance|hoa(fees)?|onetime(cost|expense))$/.test(name))
        return 'Use the matching section in Spending for “'+loan.name+'”. Other loan is only for a debt with a balance to repay.';
      if (/^(monthly|apartment|home|house)?rent(payment)?$/.test(name))
        return 'Enter rent under “Home, mortgage and rent”. It already has its own payment schedule.';
      if (/^(mortgage|mortgagepayment|(primary|main)(home|house)?mortgage)$/.test(name))
        return 'Enter the mortgage with the property it belongs to.';
    }
    const start=loan.startYear ?? plan.projectionStartYear;
    const sameLoan=(balance,apr,months,year)=>balance>0 && balance===loan.balance &&
      (apr || 0)===loan.apr && months===loan.months && start===(year ?? plan.projectionStartYear);
    const mortgage=!loan.kind || ['Other','Adjustable-rate mortgage'].includes(loan.kind);
    if (mortgage && sameLoan(plan.mortgageBalance,plan.mortgageApr,plan.mortgageMonths))
      return '“'+loan.name+'” matches the mortgage under “Home, mortgage and rent”. Keep the mortgage with your home.';
    for (const property of data.properties) {
      const key=entryName(property.name);
      if (property.balance>0 && ((mortgage && name===key) || name===key+'mortgage' || name==='mortgage'+key ||
          (mortgage && sameLoan(property.balance,property.apr,property.months,property.startYear))))
        return '“'+property.name+'” already includes its mortgage. Keep it with the property.';
    }
  }
  return null;
}

export function inheritanceConflict(plan) {
  const seen=new Set();
  for (const [index,event] of (migrateCashInheritance(plan).inheritances ?? []).entries()) {
    if (!event.included || !event.date || !event.amount || !event.share) continue;
    const name=entryName(event.name);
    const retirement=event.kind==='retirement';
    const key=JSON.stringify([event.kind,event.date,retirement && event.owner,retirement && event.account,
      name || Math.round(event.amount*event.share)]);
    if (seen.has(key)) return {index,message:'This inheritance appears twice on '+event.date+'. Keep one entry or give separate inheritances distinct names.'};
    seen.add(key);
    if (name && event.kind==='property' && plan.propertyDebt?.properties.some(p=>entryName(p.name)===name))
      return {index,message:'“'+event.name+'” is also in Spending under Additional properties. Keep an inherited property in Inheritances & other changes.'};
    if (!name || Number(event.date.slice(0,4))>=plan.projectionStartYear) continue;
    const field=retirement?'balanceInherited':event.kind==='stocks'?'balanceTaxable':null;
    if (field && (plan.accountList?.[field]?.some(row=>entryName(row.name)===name) ||
        (retirement && plan.balanceInherited>0 && entryName(plan.inheritedContractLabel)===name)))
      return {index,message:'“'+event.name+'” is already in your opening balances. Keep one entry for this inheritance.'};
  }
  return null;
}

// Only the active household supplies the projection. Separate scenarios and
// inactive drafts may legitimately contain the same accounts or bills.
export function entryConflict(inputs) {
  const couple=inputs.mode==='couple' || (!inputs.mode && inputs.couple);
  const plan=couple?inputs.couple?.shared:inputs;
  for (const owner of couple?['shared','primary','spouse']:['individual']) {
    const section=couple?inputs.couple?.[owner]:inputs;
    if (!section?.accountList) continue;
    const duplicate=accountListError(section,owner);
    if (duplicate) return {message:duplicate,page:'savings',label:'Review balances'};
    for (const {field,label,singleOnly} of typesFor(owner)) {
      const rows=section.accountList[field];
      if (!rows?.length || section[field]==null || Math.round(section[field]*100)===Math.round(accountSum(rows)*100)) continue;
      return {message:label+' has a saved balance that differs from the listed accounts. Choose which amount to keep.',
        page:singleOnly?'special':'savings',label:'Review balances'};
    }
  }
  if (plan?.lifestyleBudget?.enabled) {
    const issue=categoryConflict(plan.lifestyleBudget.items);
    if (issue) return {...issue,tab:'lifestyle',label:'Review everyday costs in Spending'};
  }
  if (plan) {
    const debt=debtConflict(plan);
    if (debt) return {message:debt,tab:'debts',label:'Review debts'};
    const inheritance=inheritanceConflict(plan);
    if (inheritance) return {...inheritance,page:'special',label:'Review inheritances'};
  }
  for (const owner of couple?['primary','spouse']:['individual']) {
    const person=couple ? inputs.couple?.[owner] : inputs;
    const years=new Set();
    for (const [index,row] of (person?.rothConversions ?? []).entries()) {
      if (years.has(row.year)) return {message:'Combine your past Roth conversions for '+row.year+' in one row per person.',
        owner,field:'rothConversions',index,part:'year',page:'taxes',label:'Review past Roth conversions'};
      years.add(row.year);
    }
  }
  return null;
}

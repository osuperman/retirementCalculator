// Only these numerical assumptions may leave the device or be changed by chat.
const personal = new Set(`currentAge retirementAge planThroughAge balance401k balanceTradIra balanceRoth
  balanceHsa contrib401k contribMatch contribHsa salaryIncome partTimeIncome partTimeYears ssIncome
  ssAge pensionIncome pensionStartAge pensionCola healthcarePre65 healthcarePost65 conversionBridge
  conversionMid conversionFinal rmdStartAge`.split(/\s+/));
const shared = new Set(`baseExpenses balanceCash balanceTaxable taxableBasisPct taxableAnnualTaxDrag
  cashReserveFloor preReturn postReturn cashReturn inflation portfolioVolatility flexibleSpending
  householdSize inheritanceAmount inheritanceYear includeInheritance projectionStartYear`.split(/\s+/));

export function chatPath(mode, field) {
  if (typeof field!=='string') return null;
  const [scope,key,...rest]=field.split('.');
  if (rest.length) return null;
  if (mode!=='couple') return personal.has(field) || shared.has(field) ? [null,field] : null;
  if (!key && shared.has(field)) return ['shared',field];
  if (scope==='shared' && shared.has(key)) return [scope,key];
  if (['primary','spouse'].includes(scope) && personal.has(key)) return [scope,key];
  return null; // Never assume which spouse to edit.
}

export function chatProfile(inputs,results) {
  const fields={};
  const record=(object,keys,prefix='')=>{
    for (const key of keys) {
      const value=object[key];
      if (Number.isFinite(value) || typeof value==='boolean') fields[prefix+key]=value;
    }
  };
  if (inputs.mode==='couple') {
    for (const owner of ['primary','spouse']) record(inputs.couple[owner],personal,owner+'.');
    record(inputs.couple.shared,shared,'shared.');
  } else {
    record(inputs,personal);
    record(inputs,shared);
  }
  const summary={};
  for (const key of ['portfolioAtEnd','totalTaxesPaid','totalUnmetCashFlow','calculationValid','depleted']) {
    const value=results.summary[key];
    if (Number.isFinite(value) || typeof value==='boolean') summary[key]=value;
  }
  return {mode:inputs.mode,inputs:fields,summary};
}

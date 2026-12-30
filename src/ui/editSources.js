import { ownersFor, scheduleYears } from './rothAnalysis.js';
import { editableRothAmounts } from './rothAmounts.js';

// Compare only exposes links to inputs with a single editor in this mode.
// Avoid guessing an owner when comparing an individual and a couple.
const personFields=new Set([
  'currentAge','retirementAge','planThroughAge','ssAge','ssIncome','salaryIncome',
  'pensionIncome','pensionStartAge','pensionCola','partTimeIncome','partTimeYears',
  'balance401k','balanceRoth401k','balanceTradIra','balanceRoth','balanceHsa',
  'healthcarePre65','healthcarePost65','medicareStartYear','medicareStartMonth',
]);
const householdFields=new Set([
  'baseExpenses','lifestyleBudget','preReturn','postReturn','cashReturn','inflation','ssCola',
  'healthInflation','balanceCash','balanceTaxable','expenseAmount','expenseYear',
  'mortgageBalance','mortgageApr','mortgageMonths','monthlyRent','saleYear','netProceeds',
  'careCost','careYear','moveYear','withholding',
]);

export function differenceTarget(path,inputs) {
  const [root,who,key,...nested]=path.split('.');
  const couple=inputs.mode==='couple';
  if (couple ? root!=='couple' || nested.length : who!=null) return null;
  const owner=couple ? who : 'individual';
  const field=couple ? key : root;
  if (householdFields.has(field)) {
    if (couple && owner!=='shared') return null;
    if (field==='baseExpenses' || field==='lifestyleBudget') return {budget:true};
  } else {
    if (!personFields.has(field) || (couple && !['primary','spouse'].includes(owner))) return null;
    if (!couple && ['pensionStartAge','pensionCola'].includes(field) && !inputs.pensionIncome) return null;
  }
  return {owner,fields:[field]};
}

// The chart aggregates spouses. Use each person's actual transfer in the
// period first, then their requested schedule if no transfer was possible.
export function conversionLinks(inputs,yearlyData,period,selectedYear) {
  const amounts=editableRothAmounts(inputs);
  const allowed=new Set(period.map(row=>row.year));
  const years=scheduleYears(inputs).filter(row=>allowed.has(row.year));
  const byYear=new Map(yearlyData.map(row=>[row.year,row]));
  const preferred=rows=>rows.find(row=>row.year===selectedYear) ?? rows[0];
  return ownersFor(inputs).flatMap(owner=>{
    const eligible=years.filter(row=>row.ages[owner]!=null);
    const actual=eligible.filter(({year})=>{
      const row=byYear.get(year);
      return (owner==='individual' ? row : row?.ownerDetails?.[owner])?.conversion>0;
    });
    const scheduled=eligible.filter(({ages})=>amounts[owner]?.[ages[owner]]>0);
    const start=preferred(actual) ?? preferred(scheduled) ?? preferred(eligible);
    return start ? [{owner,year:start.year}] : [];
  });
}

// These are the only everyday costs available in the editors. Home bills,
// medical expenses, taxes, debts and scheduled events have their own inputs.
export const everydayCategories = [
  'Groceries', 'Dining out', 'Household supplies', 'Utilities', 'Phone and internet',
  'Transportation and fuel', 'Vehicle insurance and upkeep', 'Clothing', 'Personal care',
  'Entertainment and subscriptions', 'Travel', 'Hobbies', 'Pets', 'Education',
  'Childcare', 'Gifts', 'Donations from cash', 'Life insurance', 'Professional services',
];

export const workingHealth = 'Healthcare while working';
export const annualCategories = field => field === 'workingExpenses'
  ? [...everydayCategories, workingHealth] : everydayCategories;

export const entryName = value => (value ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');

// Keep stored labels intact. Match older names to the same category when
// checking dates, without ever splitting a combined amount by guesswork.
const categories = new Map(everydayCategories.map(name=>[entryName(name),name]));
// Preserve a single existing annual amount when adding dated travel. This
// carryover can be edited or replaced, but is not a new category to add.
export const carriedBudget = 'Previous everyday budget';
categories.set(entryName(carriedBudget),carriedBudget);
for (const [alias,category] of Object.entries({
  food:'Groceries', grocery:'Groceries', restaurants:'Dining out', trips:'Travel', vacations:'Travel',
  transportation:'Transportation and fuel', gas:'Transportation and fuel', entertainment:'Entertainment and subscriptions',
  household:'Household supplies',
})) categories.set(alias,category);
export const categoryName = label => categories.get(entryName(label));

export function categoryConflict(items) {
  const ranges = new Map();
  for (const [index,item] of items.entries()) {
    const name = categoryName(item.label);
    if (!name) {
      return {index,message:'Choose an everyday category for “'+item.label+'” or remove this row. Use the separate sections below for other bills.'};
    }
    const previous = ranges.get(name) ?? [];
    const overlap = previous.find(row=>(item.from ?? 0) <= (row.to ?? 150) && (row.from ?? 0) <= (item.to ?? 150));
    if (overlap) return {index,message:name+' appears twice at the same age. Combine the amounts in one row or choose dates that don’t overlap. The last age counts.'};
    previous.push(item);
    ranges.set(name,previous);
  }
  return null;
}

export const annualSum = entries => Object.values(entries).reduce((sum,value)=>sum+value,0);

// The yearly figure is a derived value used by the existing projection.
// Null (unknown) and an explicit $0 have different meanings for working pay.
export function withAnnualCosts(inputs, field, entries) {
  const changes = {[field+'Items']:entries,[field]:entries==null ? null : annualSum(entries)};
  return inputs.mode==='couple'
    ? {...inputs,couple:{...inputs.couple,shared:{...inputs.couple.shared,...changes}}}
    : {...inputs,...changes};
}

export function annualCostsError(plan) {
  for (const field of ['workingExpenses','survivorBaseExpenses']) {
    const items = plan[field+'Items'];
    if (items==null) continue;
    if (typeof items!=='object' || Array.isArray(items) || !Number.isFinite(plan[field]) ||
        Object.entries(items).some(([name,value])=>!annualCategories(field).includes(name) ||
          !Number.isFinite(value) || value<0 || value>1e10) ||
        Math.abs(annualSum(items)-plan[field])>.00001)
      return 'Check the categories and yearly total for '+(field==='workingExpenses'?'the working budget.':'the surviving spouse.');
  }
  return null;
}

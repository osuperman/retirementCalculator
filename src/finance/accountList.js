// The projection reads the existing balance fields only. A breakdown is an
// optional companion to each total and never a second source of assets.
export const accountTypes = [
  {field:'balanceCash', label:'Cash and bank accounts', series:'cash', shared:true},
  {field:'balanceTaxable', label:'Taxable brokerage', series:'taxable', shared:true,
    hint:'The plan uses one combined cost basis percentage. Check it in Balances and contributions after changing the total.'},
  {field:'balance401k', label:'Pre-tax workplace plan', series:'k401',
    hint:'Include only pre-tax money. Employer status, withdrawal rules and investment assumptions apply to the whole group.'},
  {field:'balanceRoth401k', label:'Roth workplace plan', series:'roth',
    hint:'Check the Roth workplace contribution basis and first year in Taxes and health. Keep Roth IRA money separate.'},
  {field:'balanceTradIra', label:'Traditional IRA', series:'tradIra',
    hint:'Review the combined after-tax basis and any early-payment allocation after changing IRA balances.'},
  {field:'balanceRoth', label:'Roth IRA', series:'roth',
    hint:'The combined contribution basis and first contribution year stay unchanged. Review those details after changing the balance.'},
  {field:'balanceHsa', label:'Health savings account', series:'hsa'},
  {field:'balanceInherited', label:'Inherited account', series:'inherited', singleOnly:true,
    hint:'The individual plan supports one inherited account with its own tax and distribution settings.'},
];

export function typesFor(owner) {
  if (owner === 'individual') return accountTypes;
  if (owner === 'shared') return accountTypes.filter(type => type.shared);
  if (owner === 'primary' || owner === 'spouse') return accountTypes.filter(type => !type.shared && !type.singleOnly);
  return [];
}

const cents = amount => Math.round(amount * 100);
export const accountSum = rows => rows.reduce((sum,row) => sum + cents(row.amount), 0) / 100;

function listError(type, rows) {
  if (!Array.isArray(rows) || !rows.length) return 'Add a named account or remove the breakdown.';
  if (type.singleOnly && rows.length > 1) return 'Only one inherited account can be modeled.';
  const names = new Set();
  for (const row of rows) {
    if (!row || typeof row.name !== 'string' || !row.name.trim() || row.name.length > 80 ||
        typeof row.institution !== 'string' || row.institution.length > 80) return 'Check the account name and institution.';
    if (!Number.isFinite(row.amount) || row.amount < 0 || row.amount !== cents(row.amount)/100)
      return 'Enter a nonnegative balance with up to two decimal places.';
    const label = JSON.stringify([row.name.trim().toLowerCase(), row.institution.trim().toLowerCase()]);
    if (names.has(label)) return 'Use distinct names for accounts at the same institution.';
    names.add(label);
  }
  if (!Number.isSafeInteger(cents(accountSum(rows)))) return 'The combined balance is too large.';
  return null;
}

export function accountListError(raw, owner = 'individual') {
  const list = raw.accountList;
  if (list === undefined) return null;
  if (!list || typeof list !== 'object' || Array.isArray(list)) return 'Invalid account breakdown.';
  for (const [field, rows] of Object.entries(list)) {
    const type = typesFor(owner).find(t => t.field === field);
    if (!type) return 'Check the account type and owner.';
    const error = listError(type,rows);
    if (error) return type.label + ' · ' + error;
  }
  return null;
}

export function splitAccountList(plan, owner) {
  const list = {};
  for (const {field} of typesFor(owner)) {
    if (plan.accountList?.[field]) list[field] = structuredClone(plan.accountList[field]);
  }
  return Object.keys(list).length ? {accountList:list} : {};
}

function ownerPlan(inputs, owner) {
  if (inputs.mode !== 'couple') return owner === 'individual' ? inputs : null;
  return ['primary','spouse','shared'].includes(owner) ? inputs.couple[owner] : null;
}

export function accountGroups(inputs) {
  const owners = inputs.mode === 'couple' ? ['shared','primary','spouse'] : ['individual'];
  return owners.map(owner=>{
    const plan = ownerPlan(inputs,owner);
    const label = {individual:'Your accounts',shared:'Shared accounts',primary:'Primary',spouse:'Spouse'}[owner];
    const title = ['primary','spouse'].includes(owner) && plan.name && plan.name !== label ? label + ' · ' + plan.name : label;
    const groups = typesFor(owner).map(type=>{
      const amount = plan[type.field] ?? 0;
      const rows = plan.accountList?.[type.field] ?? [];
      return {...type,owner,title,amount,rows,stale:rows.length>0 && cents(amount)!==cents(accountSum(rows))};
    });
    return {owner,title,groups,total:groups.reduce((sum,g)=>sum+g.amount,0)};
  });
}

// An empty list sets the group to zero only after explicit confirmation.
// Passing null instead removes the names while keeping the plan balance.
export function applyAccountList(inputs,owner,field,rows) {
  const plan = ownerPlan(inputs,owner);
  const type = typesFor(owner).find(t=>t.field===field);
  if (!plan || !type) throw Error('Check the account type and owner.');
  const next = {...plan,accountList:{...plan.accountList}};
  if (rows !== null) {
    if (!Array.isArray(rows)) throw Error('Invalid account list.');
    if (rows.length) {
      const error = listError(type,rows);
      if (error) throw Error(error);
      next.accountList[field] = rows.map(({name,institution,amount})=>({name:name.trim(),institution:institution.trim(),amount}));
    }
    next[field] = accountSum(rows);
  }
  if (!rows?.length) delete next.accountList[field];
  if (!Object.keys(next.accountList).length) delete next.accountList;
  return owner === 'individual' ? next : {...inputs,couple:{...inputs.couple,[owner]:next}};
}

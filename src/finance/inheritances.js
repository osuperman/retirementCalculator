export const inheritanceTypes = {
  cash:'Cash', property:'House or other real estate', stocks:'Stocks or other investments',
  retirement:'Inherited retirement account / BCO',
};

export function newInheritance(kind) {
  return {
    kind, name:'', included:true, date:'', amount:0, share:100, destination:'cash',
    death:'', basis:null, rate:0, mortgage:0, costs:0, rent:0, action:'sell', sale:'',
    owner:'primary', birth:'', account:'ira', continuation:'unknown', relationship:'nonSpouse',
    payout:'tenYear', status:'auto', deadline:'', fee:0, minimum:0, annual:0,
  };
}

function validDate(s) {
  return typeof s==='string' && /^(18|19|2\d)\d{2}-\d\d-\d\d$/.test(s)
    && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s+'T');
}
const yearOf = s=>Number(s.slice(0,4));
const monthOf = s=>Number(s.slice(5,7));
const sells = e=>e.kind==='stocks' || (e.kind==='property' && e.action==='sell');

export const invalidNyExclusion = value => value != null &&
  (!Number.isFinite(value) || value < 0 || value > 20000);

export function inheritanceError(e) {
  if (!e || typeof e.kind!=='string' || !Object.hasOwn(inheritanceTypes,e.kind) || typeof e.name!=='string' || typeof e.included!=='boolean')
    return 'Check the inheritance type and name.';
  for (const key of ['date','death','birth','sale','deadline'])
    if (e[key]!=='' && !validDate(e[key])) return 'Check the inheritance dates.';
  if (invalidNyExclusion(e.nyExclusionLimit))
    return 'Enter your annual New York exclusion for this account from $0 to $20,000.';
  for (const key of ['amount','share','rate','basis','costs','mortgage','rent','minimum','fee','annual']) {
    if (key==='basis' && e[key]===null) continue;
    if (!Number.isFinite(e[key]) || e[key]<(key==='rate'?-100:0) ||
      e[key]>(['share','rate','fee'].includes(key)?100:1e12)) return 'Check the inheritance amounts and percentages.';
  }
  const choices={destination:['cash','taxable'],action:['sell','rent','keep'],owner:['primary','spouse'],
    continuation:['unknown','bco','standard'],account:['ira','403b','workplace','annuity'],
    relationship:['spouse','nonSpouse'],payout:['tenYear','lifeExpectancy'],status:['auto','beforeRbd','onOrAfterRbd']};
  for (const [key,options] of Object.entries(choices))
    if (!options.includes(e[key])) return 'Check your inheritance choices.';
  return null;
}

export function missingInheritanceAmount(entry) {
  return entry.included && !(entry.amount > 0);
}

export function pendingInheritance(e,start,end) {
  const invalid=inheritanceError(e);
  if (invalid) return invalid;
  if (!e.amount) return 'Enter an amount above $0.';
  if (!e.share) return 'Enter a share above 0%.';
  if (!e.date || yearOf(e.date)>end) return 'Enter a receipt date within the plan or earlier.';
  if (e.kind==='cash') return yearOf(e.date)<start ? 'Include earlier cash in your starting balances instead.' : '';
  if (!e.death || e.death>e.date) return 'Enter a date of death on or before the receipt date.';
  if (sells(e) && (!e.sale || e.sale<e.date || yearOf(e.sale)<start))
    return 'Enter a sale date on or after receipt and within or after the plan.';
  if (e.kind==='retirement') {
    if (!e.birth || e.birth>=e.death) return 'Enter the original owner’s birth date before the date of death.';
    if (e.deadline && e.deadline<e.date) return 'Check the contract deadline. It comes before receipt.';
    if (e.account!=='annuity' && e.payout==='tenYear' && yearOf(e.date)>yearOf(e.death)+10) return 'Receipt falls after the 10-year deadline. Check these dates.';
    if (e.account==='annuity' && !e.deadline && !e.annual) return 'Enter the annual payment or the final date from your annuity contract.';
  }
  return '';
}

export function inheritanceScenario(plan,delay=0) {
  plan=migrateCashInheritance(plan);
  const shift = date=>{
    if (!date || !delay) return date;
    const shifted=String(yearOf(date)+delay)+date.slice(4);
    return validDate(shifted)?shifted:shifted.slice(0,8)+'28';
  };
  const events=(plan.inheritances??[]).map(e=>{
    if (e.date && yearOf(e.date)<plan.projectionStartYear) return e;
    if (!delay) return {...e,included:false};
    return {...e,date:shift(e.date),sale:shift(e.sale),death:shift(e.death),deadline:shift(e.deadline)};
  });
  return {inheritances:events,inheritanceAmount:0,inheritanceYear:null};
}

export function expectsInheritance(plan) {
  return !!migrateCashInheritance(plan).inheritances?.some(e=>e.included &&
    !pendingInheritance(e,plan.projectionStartYear,Infinity) && yearOf(e.date)>=plan.projectionStartYear);
}

export function openingHoldings(plan,start) {
  return (plan.inheritances??[]).filter(e=>['stocks','retirement'].includes(e.kind) &&
    e.included && !pendingInheritance(e,start,Infinity) && yearOf(e.date)<start);
}

export function openingInheritance(plan,start) {
  return openingHoldings(plan,start).reduce((total,e)=>total+e.amount*e.share/100,0);
}

// NY IT-201 line 29. Only apply a legacy confirmation if the plan identifies
// one whole IRA unambiguously. An entered limit is already the person's share.
export function nyInheritedLimit(plan, entry) {
  if (entry.account==='annuity') return 0;
  if (entry.nyExclusionLimit != null) return entry.nyExclusionLimit;
  if (plan.inheritedNyEligible!==true || plan.balanceInherited>0 ||
      entry.account!=='ira' || entry.share!==100) return 0;
  return plan.inheritances?.filter(e=>e.kind==='retirement').length===1 ? 20000 : 0;
}

// A distribution has to occur after the decedent would have reached 59½.
// Only the amount the beneficiary confirms as available may be excluded.
function nyEligibleDate(birth) {
  const date = new Date(birth+'T00:00:00Z');
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth()+714,1);
  const last = new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
  date.setUTCDate(Math.min(day,last));
  return date.toISOString().slice(0,10);
}

export function inheritedPositions(flows, openingBalance=0, openingBasis=0) {
  const contracts = flows?.contracts || [];
  if (!contracts.length) return undefined;
  return openingBalance>0 ? [...contracts, {owner:'primary',balance:openingBalance,basis:openingBasis}] : contracts;
}

// Old files stored one January cash payment. A matching dated entry replaces it,
// including its exact date and inclusion choice. Never merge two list entries.
export function migrateCashInheritance(plan) {
  const {inheritanceAmount:amount,inheritanceYear:year,includeInheritance,inheritances=[]}=plan;
  if (!(amount>0) || !Number.isFinite(amount) || !Array.isArray(inheritances)) return plan;
  const date=year ? year+'-01-01' : '';
  if (date && !validDate(date)) return plan;
  const replaced=year && inheritances.some(e=>e?.kind==='cash' && validDate(e.date) &&
    yearOf(e.date)===year && Math.round(e.amount*e.share)===Math.round(amount*100));
  const events=replaced ? inheritances : [...inheritances,
    {...newInheritance('cash'),date,amount,included:includeInheritance!==false}];
  return {...plan,inheritances:events,inheritanceAmount:0,inheritanceYear:null,includeInheritance:true};
}

// One state per projection, never shared across trials. January 1 deposits can
// fund that year's expenses. Later deposits settle after withdrawals and growth.
export function inheritanceSchedule(plan,start,required) {
  const entries=(plan.inheritances??[]).filter(e=>e.included && !pendingInheritance(e,start,Infinity))
    .map(e=>({e,balance:e.amount*e.share/100,basis:(e.basis??(e.account==='annuity'?0:e.amount))*e.share/100,
      nyLimit:e.kind==='retirement'?nyInheritedLimit(plan,e):0,
      nyDate:e.kind==='retirement'?nyEligibleDate(e.birth):null}));
  return (schedule,year,age,marketReturn,spouseAge)=>{
    if (!entries.length) return;
    const flows={cash:0,taxable:0,closingCash:0,closingTaxable:0,ordinary:0,gain:0,investmentIncome:0,
      stocks:0,stockBasis:0,retirement:0,annuityBasis:0,required:0,property:0,payments:0,rent:0,details:[],
      nyEligible:{primary:0,spouse:0},contracts:[]};
    schedule.bequests=flows;
    for (const state of entries) {
      const {e}=state;
      const received=yearOf(e.date);
      if (year<received || (year===received && monthOf(e.date)>schedule.monthsAlive)) continue;
      const share=e.share/100;
      const label=e.name || inheritanceTypes[e.kind];
      function deposit(date,amount,reason,destination='cash') {
        const early=date.endsWith('-01-01');
        const key=destination==='cash' ? (early?'cash':'closingCash') : (early?'taxable':'closingTaxable');
        flows[key]+=amount;
        flows.details.push({date,label,amount,reason,destination});
      }
      if (e.kind==='cash') {
        if (year===received) deposit(e.date,state.balance,'Cash',e.destination);
        continue;
      }
      const first=year===received;
      const sale=sells(e) && yearOf(e.sale)===year && monthOf(e.sale)<=schedule.monthsAlive;
      if (sells(e) && yearOf(e.sale)<year) continue;
      if (first) flows.details.push({date:e.date,label,amount:state.balance,reason:inheritanceTypes[e.kind]});
      const from=first?monthOf(e.date):1;
      const months=Math.max(0,(sale?monthOf(e.sale)-1:schedule.monthsAlive)-from+1);
      if (e.kind==='retirement') {
        if (!state.balance) continue;
        const deathYear=yearOf(e.death);
        const annuity=e.account==='annuity';
        const final=Math.min(e.deadline?yearOf(e.deadline):Infinity,!annuity && e.payout==='tenYear'?deathYear+10:Infinity);
        const due=annuity?0:required({year,age:e.owner==='spouse'?(spouseAge??age):age,balance:state.balance,
          deathYear,deceasedBirthYear:yearOf(e.birth),relationship:e.relationship,payoutRule:e.payout,
          ownerRmdStatus:e.status,finalDistributionYear:final});
        flows.required+=due;
        const requested=Math.max(due,e.annual);
        const gross=year>=final?state.balance:Math.min(state.balance,requested?Math.max(requested,e.minimum):0);
        const taxable=e.account==='annuity'?Math.min(gross,Math.max(0,state.balance-state.basis)):gross;
        state.basis-=gross-taxable;
        flows.ordinary+=taxable;
        if (e.account==='annuity') flows.investmentIncome+=taxable;
        if (gross) {
          flows.payments+=gross;
          const paid = first?e.date:year+'-01-01';
          if (paid>=state.nyDate) flows.nyEligible[e.owner]+=Math.min(taxable,state.nyLimit);
          deposit(paid,gross*(1-e.fee/100),'Account payment after fees');
        }
        state.balance=(state.balance-gross)*(1+marketReturn)**(months/12);
        flows.retirement+=state.balance;
        flows.contracts.push({owner:e.owner,balance:state.balance,basis:annuity?state.basis:0,
          payment:gross,taxable,fee:gross*e.fee/100});
        // Unrecovered cost offsets only this contract, never another inherited account.
        if (annuity) flows.annuityBasis+=Math.min(state.balance,Math.max(0,state.basis));
        continue;
      }
      state.balance*=(1+e.rate/100)**(months/12);
      if (e.kind==='property' && e.action==='rent' && months && e.rent) {
        const rent=e.rent*months/12*share;
        flows.rent+=rent;
        flows.ordinary+=rent;
        flows.investmentIncome+=rent;
        deposit(year+'-12-31',rent,'Net rent');
      }
      const debt=e.kind==='property'?e.mortgage*share:0;
      if (sale) {
        const net=state.balance-e.costs*share;
        flows.gain+=Math.max(0,net-state.basis);
        schedule.costs+=Math.max(0,debt-net);
        deposit(e.sale,Math.max(0,net-debt),'Sale proceeds',e.destination);
      } else if (e.kind==='stocks') {
        flows.stocks+=state.balance;
        flows.stockBasis+=state.basis;
      } else flows.property+=state.balance-debt;
    }
    schedule.inheritance+=flows.cash+flows.taxable+flows.closingCash+flows.closingTaxable;
  };
}

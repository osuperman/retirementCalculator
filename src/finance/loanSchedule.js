export const loanKinds = ['Car loan','Student loan','Parent PLUS loan','Credit card','Personal loan',
  'Medical bill','Home equity loan','Home equity line of credit','401(k) loan','Car lease',
  'Buy now, pay later','Tax debt','Adjustable-rate mortgage','Reverse mortgage','Family loan',
  'Business loan','Margin loan','Balloon loan','Child support','Alimony','Boat or RV','Furniture or appliances','Other'];
export const isCommitment=kind=>['Alimony','Child support','Car lease'].includes(kind);
export const borrowers=['Me','Spouse','Joint'];
export const strategies=['Highest rate first','Smallest balance first','Split extra payments'];
export const loanFields=['payment','minimum','extra','defer','interestOnly','changeMonth','newRate',
  'payoff','forgive','draw','drawMonths','finalCost','income','incomeShare','incomeGrowth','fees','exitMonth'];

export function loanError(row) {
  if (row.kind!=null && !loanKinds.includes(row.kind) || row.borrower!=null && !borrowers.includes(row.borrower))
    return 'Choose a loan type and borrower.';
  for (const key of loanFields) {
    const n=row[key];
    if (n==null) continue;
    const month=['defer','interestOnly','changeMonth','payoff','forgive','drawMonths','exitMonth'].includes(key);
    const limit=month?row.months:['newRate','incomeShare','incomeGrowth'].includes(key)?1:1e12;
    if (!Number.isFinite(n) || n<0 || n>limit || (month && !Number.isInteger(n)))
      return 'Check amounts and rates. Month numbers must be whole numbers within the loan term.';
  }
  if (row.payment && row.payment<(row.minimum||0)) return 'Enter a monthly payment at least as high as the minimum.';
  if (row.draw && !row.drawMonths) return 'Enter how many months you expect to borrow.';
  if (row.changeMonth && row.newRate==null) return 'Enter the new interest rate.';
  if (row.incomeShare && !row.income) return 'Enter annual income for the payment estimate.';
  if (row.kind==='401(k) loan' && (row.startYear!=null || row.borrower==='Joint' || row.draw || row.finalCost || row.fees)) return 'Use an existing 401(k) loan with one borrower. Leave draws, fees and buyouts blank.';
  return null;
}

const installment=(balance,r,n)=>r?balance*r/-Math.expm1(-n*Math.log1p(r)):balance/n;
const cache=new WeakMap();
// Build all loans together so a monthly extra budget can be allocated once.
// Plan edits replace the containing object. Cache only for that plan/calendar.
export function loanTimeline(data,start) {
  const prior=cache.get(data);
  if (prior?.start===start) return prior.rows;
  const rows=data.debts.map(loan=>({loan,offset:((loan.startYear??start)-start)*12,left:loan.balance,months:[]}));
  const end=Math.max(0,...rows.map(r=>r.offset+r.loan.months));
  for(let t=Math.min(0,...rows.map(r=>r.offset));t<end;t++){
    const active=[];
    for(const row of rows){
      const {loan:l,offset}=row;
      const m=t-offset+1;
      if(m<1 || m>l.months || row.closed) continue;
      if(!row.left && !(l.draw && m<=l.drawMonths)) continue;
      const rate=(l.changeMonth && m>=l.changeMonth?l.newRate:l.apr)/12;
      const opening=row.left;
      const draw=m<=l.drawMonths?l.draw||0:0;
      const interest=(opening+draw)*rate;
      const due=opening+draw+interest+(l.fees||0);
      const paused=m<=l.defer || l.kind==='Reverse mortgage';
      const interestOnly=m<=l.interestOnly;
      if(!row.base || m===l.changeMonth || draw || m===l.defer+1 || m===l.interestOnly+1)
        row.base=installment(opening+draw,rate,l.months-m+1);
      const incomePayment=l.incomeShare?l.income*l.incomeShare*(1+(l.incomeGrowth||0))**Math.floor((m-1)/12)/12:null;
      const regular=paused?0:interestOnly?interest:incomePayment??(l.payment||row.base);
      const settle=m===l.payoff || (l.kind==='401(k) loan' && m===l.exitMonth) || m===l.months || (data.settleMonth && t+1===data.settleMonth && !isCommitment(l.kind));
      const forgiven=m===l.forgive?due:0;
      row.closed=settle || !!forgiven;
      const paid=forgiven?0:settle?due:Math.min(due,Math.max(regular,paused?0:l.minimum||0)+(l.extra||0)+(l.fees||0));
      row.left=Math.max(0,due-paid-forgiven);
      if(row.left<1e-7) row.left=0;
      row.current={opening,draw,interest,rate,payment:paid+(!row.left?l.finalCost||0:0),remaining:row.left,forgiven};
      row.months.push(row.current);
      if(row.left && !paused && t>=0 && !isCommitment(l.kind)) active.push(row);
    }
    let extra=data.budget||0;
    if(!extra) continue;
    active.sort((a,b)=>data.order===strategies[0]?b.current.rate-a.current.rate:a.left-b.left);
    active.forEach((row,i)=>{
      const paid=Math.min(row.left,data.order===strategies[2]?extra/(active.length-i):extra);
      row.current.payment+=paid;
      row.current.remaining=row.left-=paid;
      if(!row.left) row.current.payment+=row.loan.finalCost||0;
      extra-=paid;
    });
  }
  // Apply both regular and shared payments to accrued interest before principal.
  // Track the amount actually borrowed separately from interest added during a pause.
  for (const row of rows) {
    let principal=row.loan.balance;
    for (const month of row.months) {
      principal+=month.draw;
      month.principal=month.forgiven ? 0 : Math.max(0,principal-month.remaining);
      principal-=month.principal;
    }
  }
  cache.set(data,{start,rows});
  return rows;
}

export function loanYearDetail(row,yearOffset,count=12){
  const i=yearOffset*12-row.offset;
  const months=i<0?[]:row.months.slice(i,i+count);
  const sum=key=>months.reduce((n,m)=>n+m[key],0);
  if(isCommitment(row.loan.kind)) return {months:months.length,monthly:months.map(m=>m.payment),
    remaining:0,payment:sum('payment'),interest:0,principal:0};
  const remaining=months.at(-1)?.remaining??(i===0?row.loan.balance:row.months[i-1]?.remaining??0);
  return {months:months.length,monthly:months.map(m=>m.payment),remaining,payment:sum('payment'),
    interest:sum('interest'),principal:sum('principal')};
}

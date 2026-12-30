import test from 'node:test';
import assert from 'node:assert/strict';
import {zero,couple} from './fixtures.mjs';
import {simulatePlan} from '../src/finance/engine.js';
import {loanTimeline,loanYearDetail} from '../src/finance/loanSchedule.js';
import {mortgageYear} from '../src/finance/propertyDebt.js';

const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<.005,actual+' vs '+expected);
const loan={kind:'Personal loan',name:'Loan',startYear:null,balance:1000,apr:.12,months:4};
const timeline=terms=>loanTimeline({debts:[{...loan,...terms}]},2026)[0];
const project=(terms,joint=false)=>{
  const shared={balanceCash:10000,propertyDebt:{properties:[],debts:[{...loan,...terms}]}};
  const input=joint?{mode:'couple',couple:couple({},{},shared)}:{...zero,...shared};
  const result=simulatePlan(input);
  assert.equal(result.summary.calculationValid,true,JSON.stringify(result.summary.blockers));
  return result.yearlyData[0];
};
function ledger(row,expected) {
  assert.equal(row.months.length,expected.length);
  row.months.forEach((m,i)=>{
    ['interest','payment','remaining','forgiven','principal'].forEach((key,k)=>close(m[key],expected[i][k]??0));
    close(m.opening+m.draw+m.interest,m.payment+m.forgiven+m.remaining);
  });
}

test('D01 Pause, interest-only, new rate and settlement with no double principal',()=>{
  // First pause adds 10. Pay interest on 1,010. Two equal new installments
  // X satisfy 1010*1.02^2 - 1.02*X - X = 0, or 520.20 each.
  const terms={kind:'Adjustable-rate mortgage',defer:1,interestOnly:2,changeMonth:3,newRate:.24};
  const row=timeline(terms);
  ledger(row,[[10,0,1010],[10.1,10.1,1010],[20.2,520.2,510,0,490],[10.2,520.2,0,0,510]]);
  close(loanYearDetail(row,0,2).remaining,1010);
  for(const joint of [false,true]){
    const r=project(terms,joint);
    close(r.schedule.additional.principal,1000);
    close(r.schedule.additional.interest,50.50);
    close(r.schedule.additional.payments,1050.50);
    assert.equal(r.spending,1051); // the annual funding request rounds $1,050.50
    assert.equal(r.fromCash,1051);
    close(r.total,8949);
  }
});

test('D02 Student loan discharge precedes payment and reverse draws never fund the budget',()=>{
  const student={kind:'Student loan',payment:110,forgive:3};
  ledger(timeline(student),[[10,110,900,0,100],[9,110,799,0,101],[7.99,0,0,806.99]]);
  const reverse={kind:'Reverse mortgage',draw:100,drawMonths:2,months:3};
  ledger(timeline(reverse),[[11,0,1111],[12.11,0,1223.11],[12.2311,1235.3411,0,0,1200]]);
  for(const joint of [false,true]){
    close(project(student,joint).total,9780);
    const r=project(reverse,joint);
    close(r.total,8765);
    close(r.schedule.additional.inflows,0);
    close(r.schedule.additional.interest,35.3411);
  }
});

test('D03 Each funded 401(k) loan payment returns to the borrower on an accelerated exit',()=>{
  const exit={kind:'401(k) loan',months:12,payment:110,exitMonth:2};
  ledger(timeline(exit),[[10,110,900,0,100],[9,909,0,0,900]]);
  for(const borrower of ['Me','Spouse']){
    const r=project({...exit,borrower},true);
    close(r.k401,1019);
    close(r.cash,8981);
    close(r.total,10000);
    assert.deepEqual(['primaryRepayment','spouseRepayment'].map(k=>r.schedule.additional[k]||0),
      borrower==='Me'?[1019,0]:[0,1019]);
  }
  close(project(exit).k401,1019);
});

test('D04 Shared extra follows priority, caps, reallocates, skips pauses and commitments',()=>{
  const debts=[{...loan,payment:110},{...loan,name:'Small',balance:150,payment:100,apr:0},
    {...loan,name:'Paused',apr:.24,defer:1},{...loan,name:'Lease',kind:'Car lease',payment:250}];
  for(const [order,budget,first,second] of [
    ['Highest rate first',200,310,100],['Smallest balance first',200,260,150],
    ['Split extra payments',200,260,150],['Split extra payments',80,150,140],
    ['Highest rate first',2000,1010,150],['Highest rate first',0,110,100],
  ]){
    const rows=loanTimeline({debts,budget,order},2026);
    assert.deepEqual(rows.map(r=>r.months[0].payment),[first,second,0,250]);
    close(rows[0].months[0].remaining+rows[1].months[0].remaining,Math.max(950-budget,0));
    close(rows[2].months[0].remaining,1020);
  }
});

test('D05 Mortgage over 30 years matches the monthly discounted payment stream and running balance',()=>{
  for(const annual of [0,.06125]){
    const rate=annual/12;
    const payment=300000/Array.from({length:360},(_,i)=>(1+rate)**(-1-i)).reduce((a,b)=>a+b);
    let balance=300000;
    for(let month=0;month<360;month++){
      balance+=balance*rate-payment;
      const actual=mortgageYear(300000,annual,360,month,1);
      close(actual.remaining,balance);
      close(actual.payment,payment);
    }
    close(balance,0);
  }
});

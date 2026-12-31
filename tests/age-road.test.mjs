import test from 'node:test';
import assert from 'node:assert/strict';
import { ROAD_EDGE, placePlates, plateText, roadLeft, roadStretches, roadTicks, tickPlace, yearCenter } from '../src/ui/ageRoad.js';
import { chartDollars, dollarTicks, hideEmptyAccounts } from '../src/ui/projectionView.js';
import { planRoad } from '../src/ui/savedComparison.js';

// One made-up person, 60 to 70, who retires at 62. Each year needs $50,000.
const plan=(gaps={},couple=false)=>Array.from({length:11},(_,i)=>({
  year:2030+i,age:60+i,...(couple?{spouseAge:57+i}:{}),
  phase:i<2?'accumulation':'flex',unmetCashFlow:gaps[60+i] ?? 0,
}));
const summary=rows=>({year1Spending:50_000,totalUnmetCashFlow:rows.reduce((sum,row)=>sum+row.unmetCashFlow,0)});
const read=(rows,options)=>roadStretches(rows,summary(rows),options).map(run=>[run.kind,rows[run.from].age,rows[run.to].age,run.label]);

test('SR01 the road covers every year once and matches the shortfall years',()=>{
  assert.deepEqual(read(plan()),[['before',60,61,'Before retirement'],['covered',62,70,'Expenses covered through age 70']]);
  // Short from 67 to 70: the first short year leaves three more after it.
  const late=plan({67:9_000,68:50_000,69:50_000,70:50_000});
  assert.deepEqual(read(late),[['before',60,61,'Before retirement'],['covered',62,66,'Covered'],['short',67,70,'3 more years of expenses to cover']]);
  const last=plan({69:20_000,70:20_000});
  assert.equal(read(last).at(-1)[3],'One more year of expenses to cover');
  // A gap that closes again can't be counted as years left.
  const middle=plan({64:30_000});
  assert.deepEqual(read(middle).slice(1),[['covered',62,63,'Covered'],['short',64,64,'Not covered'],['covered',65,70,'Covered']]);
});

test('SR01 a tiny rounding gap changes nothing, and a missing budget claims nothing',()=>{
  assert.deepEqual(read(plan({66:1})),read(plan()));
  assert.deepEqual(read(plan(),{missingBudget:true}).at(-1),['unknown',62,70,'']);
});

test('SR06 every saved plan sits on one shared line of ages',()=>{
  // The list runs from 50 to 74, or 25 years, so each year is 4% of the line.
  const place=(rows,inputs={baseExpenses:50_000})=>planRoad({inputs,results:{yearlyData:rows,summary:summary(rows)}},50,74)
    .map(({kind,left,width})=>[kind,Math.round(left*1e6)/1e6,Math.round(width*1e6)/1e6]);
  assert.deepEqual(place(plan()),[['before',40,8],['covered',48,36]]);
  assert.deepEqual(place(plan({67:9_000,68:50_000,69:50_000,70:50_000})),[['before',40,8],['covered',48,20],['short',68,16]]);
  // No everyday budget yet, so the road can't call the retirement years covered.
  assert.deepEqual(place(plan(),{baseExpenses:0}).at(-1),['unknown',48,36]);
});

test('SR02 every year has one place on the road, the ages and both charts',()=>{
  // Eleven years across 1,116 px, less an 8 px edge on each side, is 100 px a year.
  const rows=plan();
  assert.equal(ROAD_EDGE,8);
  assert.equal(yearCenter(0,11,1116),58);
  assert.equal(yearCenter(10,11,1116),1058);
  // Already retired: bars start at the left, so the years leave a margin for dollar labels.
  assert.equal(roadLeft(rows),8);
  assert.equal(roadLeft(rows.slice(2)),52);
  assert.equal(roadLeft(rows.slice(0,2)),8);
  assert.deepEqual(roadTicks(rows,1116,2,20),[0,1,2,3,4,5,6,7,8,9,10]);
  // At 120 px a year is 9.5 px and an age needs 32 px, so 62 leaves no room for 60 or 65.
  assert.deepEqual(roadTicks(rows,120,2,20),[2,10]);
});

test('SR02 a long age at either end stays within 8 pixels of the road',()=>{
  // A 358-pixel road on a 390-pixel phone. The last of 36 years centers at 345.
  assert.equal(tickPlace(345,40,358),345);
  assert.equal(tickPlace(345,62,358),335);
  assert.equal(tickPlace(13,62,358),23);
});

test('SR02 plates name each date once, and fall back to ages alone when names do not fit',()=>{
  const rows=plan({67:9_000,68:9_000,69:9_000,70:9_000}), width=text=>text.length*8;
  const events=[{year:2030,type:'start',label:'Plan begins'},{year:2032,type:'retirement',label:'Retirement'},
    {year:2032,type:'roth',label:'Primary: First Roth conversion'},{year:2037,type:'shortfall',label:'First year with a shortfall'},
    {year:2040,type:'end',label:'Plan ends'},{year:2060,type:'other',label:'Outside the plan'}];
  const roomy=placePlates(events,rows,1116,width);
  assert.equal(roomy.named,true);
  assert.deepEqual(roomy.plates.map(plate=>[plate.text,plate.label,plate.tone]),[
    ['60','Plan begins','end'],['62','Retirement, Primary: First Roth conversion','event'],['67','First year with a shortfall','short'],['70','Plan ends','end']]);
  for (const [i,a] of roomy.plates.entries()) for (const b of roomy.plates.slice(i+1))
    assert.ok(a.lane!==b.lane || a.box.b<=b.box.a || b.box.b<=a.box.a,'plates in one row never overlap');
  const tight=placePlates(events,rows,240,width);
  assert.equal(tight.named,false);
  assert.deepEqual(tight.plates.map(plate=>plate.text),['60','62','67','70']);
  assert.equal(plateText(2032,plan({},true)),'62/59');
});

test('SR03 dollar lines use round amounts and start at zero',()=>{
  const lines=(...amounts)=>dollarTicks(amounts.map(total=>({total})),['total'],[],2);
  assert.deepEqual(lines(0,1_047_153),[0,500_000,1_000_000]);
  assert.deepEqual(lines(7_150_000),[0,2_500_000,5_000_000]);
  assert.deepEqual(lines(0),[0]);
  const rows=[{income:100_000,withdrawals:0,gap:196_000}];
  assert.deepEqual(dollarTicks(rows,[],['income','withdrawals','gap'],3),[0,100_000,200_000]);
  assert.equal(chartDollars(rows,[],['income','withdrawals','gap'])(200_000),'$200K');
});

test('SR03 dollar lines continue below zero for a negative amount',()=>{
  const home=[{value:300_000,net:-120_000},{value:280_000,net:40_000}];
  assert.deepEqual(dollarTicks(home,['value','net'],[],3),[-100_000,0,100_000,200_000,300_000]);
  const money=chartDollars(home,['value','net']);
  assert.deepEqual([-100_000,0,300_000].map(money),['−$100K','$0','$300K']);
  assert.deepEqual(dollarTicks([{net:-90}],['net'],[],3),[-75,-50,-25,0]);
  // Stacked parts on each side of zero add up separately.
  assert.deepEqual(dollarTicks([{a:200,b:100,c:-100}],[],['a','b','c'],3),[-100,0,100,200,300]);
});

test('an account that stays at $0 draws no line, and a balance still falls to zero', () => {
  const rows=[[90,40],[80,0],[70,0],[60,0],[50,25],[40,0]].map(([Cash,Inherited],i)=>({year:2030+i,Cash,Inherited,total:Cash+Inherited}));
  const drawn=hideEmptyAccounts(rows,['Cash','Inherited']);
  assert.deepEqual(drawn.map(row=>row.Inherited),[40,0,null,0,25,0]);
  assert.deepEqual(drawn.map(row=>row.Cash),[90,80,70,60,50,40]);
  assert.deepEqual(drawn.map(row=>row.total),rows.map(row=>row.total));
  assert.equal(rows[2].Inherited,0,'the plan itself is unchanged');
  assert.deepEqual(hideEmptyAccounts([{HSA:0},{HSA:.2},{}],['HSA']).map(row=>row.HSA),[null,null,null]);
});

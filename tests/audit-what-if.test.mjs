import test from 'node:test';
import assert from 'node:assert/strict';
import {zero,couple} from './fixtures.mjs';
import {simulatePlan} from '../src/finance/engine.js';
import {applyForecast,forecastEdits,forecastOutcome,editRate} from '../src/ui/forecasts.js';
import {guardrailPreview} from '../src/ui/guardrailModel.js';
import {stressTrial,stressEffect} from '../src/ui/stressModel.js';
import {sequenceTrials,stressTimeline} from '../src/ui/stressAnalysis.js';
import {comparePlans,bestChoice} from '../src/ui/planning.js';
import {retirementReport} from '../src/ui/retirementReport.js';

const base={...zero,planThroughAge:62,balanceRoth:100000,baseExpenses:10000,flexibleSpending:false};
const compute=(inputs,kind,options={})=>comparePlans(inputs,{kind,legacy:0,...options});
const shared=p=>p.mode==='couple'?p.couple.shared:p;
const joint=p=>({mode:'couple',couple:couple({planThroughAge:p.planThroughAge,balanceRoth:60000},
  {planThroughAge:p.planThroughAge,balanceRoth:40000},{...p,balanceRoth:0})});

test('W01 Sparse forecasts follow changing untouched fields, preserve both owners and avoid double sale growth',()=>{
  const plan={...base,saleYear:2028,netProceeds:15000};
  for(const input of [plan,joint(plan)]){
    const original=structuredClone(input);
    assert.equal(forecastEdits({},'custom',{cashReturn:'-'}),null);
    const edits=forecastEdits({},'custom',{homeValue:'100000',homeAppreciation:'10',postReturn:'10'});
    const preview=applyForecast(input,'custom',edits);
    assert.ok(Math.abs(shared(preview).netProceeds-36000)<.005);
    // 90,000 * 1.10 = 99,000, then 89,000 * 1.10 = 97,900.
    // Sale proceeds go into cash and cover the third bill.
    assert.equal(forecastOutcome(preview).ending,133690);
    assert.deepEqual(input,original);
    assert.strictEqual(applyForecast(input,'expected',edits),input);
    const changed=structuredClone(input);
    shared(changed).inflation=.02;
    const revised=applyForecast(changed,'custom',editRate(input,'custom',edits,'netProceeds',7000));
    assert.equal(shared(revised).netProceeds,7000);
    assert.equal(shared(revised).inflation,.02);
    if(input.couple){
      assert.deepEqual(revised.couple.primary,input.couple.primary);
      assert.deepEqual(revised.couple.spouse,input.couple.spouse);
    }
  }
});

test('W02 Explicit loss, replacement bill, later returns, sequence reversal and no benefits control',()=>{
  const plan={...base,planThroughAge:61,retirementShockRate:-.9,expenseAmount:1000,expenseYear:2026,expenseMonth:12};
  for(const input of [plan,joint(plan)]){
    const original=structuredClone(input);
    const trial=stressTrial(input,['expense','crash','returns'],{
      expenseAmount:5000,expenseYear:2027,retirementShockRate:-20,postReturn:10});
    assert.equal(shared(trial.plan).expenseMonth,1);
    assert.deepEqual(trial.results.yearlyData.map(r=>r.total),[72000,62700]);
    assert.deepEqual(input,original);
    const flat=stressTrial(input,[],{});
    const noSS=stressTrial(input,['benefits'],{ssReductionRate:50,ssReductionYear:2026});
    assert.deepEqual(stressEffect(flat.results,noSS.results,2026),{changed:false,benefitYear:undefined});
    const [forward,reverse]=sequenceTrials(trial.plan,[-30,20]);
    assert.deepEqual(stressTimeline(forward,reverse,false).map(r=>[r.open,r.total,r.difference]),
      [[63000,108000,45000],[57600,65100,7500]]);
  }
});

test('W03 A preview loss can trigger a spending cut without saving the loss',()=>{
  const plan={...base,planThroughAge:61};
  for(const inputs of [plan,joint(plan)]){
    const rule={trigger:20,cut:25,market:'loss',loss:30};
    const preview=guardrailPreview(inputs,rule,false);
    assert.deepEqual(preview.rows.map(r=>[r.spending,r.cut,r.ending]),[[10000,0,63000],[7500,2500,55500]]);
    assert.equal(preview.off.ending,53000);
    assert.equal(preview.totalCut,2500);
    assert.equal(shared(preview.plan).retirementShockRate,shared(inputs).retirementShockRate);
    assert.equal(forecastOutcome(preview.plan).ending,80000);
    assert.equal(guardrailPreview(inputs,{...rule,cut:0},false).on.ending,53000);
  }
});

test('W04 Working comparisons and reports include salary income tax and payroll exactly once',()=>{
  const worker={retirementAge:61,planThroughAge:61,salaryIncome:50000};
  const settings={moveYear:2026,destinationRate:0,baseExpenses:1000,balanceCash:10000};
  const single={...zero,...worker,...settings};
  const two={mode:'couple',couple:couple(worker,{retirementAge:61,planThroughAge:61},settings)};
  for(const [inputs,income] of [[single,3820],[two,1780]]){
    const results=simulatePlan(inputs);
    const report=retirementReport({inputs,results,real:false},{from:2026,to:2027,sections:['outlook','taxes']});
    assert.equal(report.blocks[0].data[2][1],income+3825);
    assert.deepEqual(report.blocks[1].data[0].slice(1,3),[income,3825]);
    const rows=compute(inputs,'retirement');
    assert.equal(rows[0].tax,income+3825);
    assert.deepEqual(rows.slice(1).map(r=>r.tax).sort((a,b)=>a-b),
      inputs===single?[0,7645]:[0,0,5605,5605]);
  }
});

test('W05 All study types and decision explanations match short deterministic ledgers',()=>{
  const work=compute(base,'retirement',{legacy:80000});
  assert.deepEqual(work.slice(1).map(r=>[r.label,r.end]),[['Retire at 61',80000],['Retire at 62',90000],['Retire at 60',70000]]);
  assert.match(bestChoice('retirement',work,62),/fewest.*Retire at 61/);
  const benefits=compute({...base,currentAge:63,retirementAge:63,planThroughAge:64,ssIncome:12000},'social');
  assert.deepEqual(benefits.map(r=>r.end),[80000,98000,89600]);
  assert.match(bestChoice('social',benefits,64),/18,000 more/);
  const roth=compute({...zero,balanceTradIra:10000},'roth',{cap:10000,exitRate:25});
  assert.deepEqual(roth.map(r=>r.end),[7500,...Array.from({length:11},(_,i)=>10000-i*250)]);
  assert.match(bestChoice('roth',roth,60),/2,500 more/);
  const orders=compute(base,'cash');
  assert.deepEqual(orders.map(r=>r.end),[70000,70000,70000,70000,70000]);
  assert.match(bestChoice('cash',orders,62),/No choice/);
  assert.deepEqual(compute(base,'spending',{essential:80}).map(r=>r.end),[70000,76000,70000,43000,44000]);
  assert.deepEqual(compute(base,'pension',{lump:5000}).map(r=>r.end),[70000,75000]);
  assert.deepEqual(compute(joint(base),'survivor',{year:2026,survivor:50}).map(r=>r.end),[70000,80000,80000]);
  const loss=compute({...base,moveYear:2026,destinationRate:0,pensionIncome:30000,pensionStartAge:60},
    'harvest',{year:2026,loss:4000,carry:0});
  assert.deepEqual(loss.map(r=>[r.deduction,r.remaining,r.tax,r.savings]),[[3000,1000,1090,330],[1000,0,1240,112],[0,0,1352,0]]);
  const short=compute({...base,balanceRoth:0},'retirement');
  assert.deepEqual(short.slice(1).map(r=>r.gap),[10000,20000,30000]);
  assert.match(bestChoice('retirement',short,62),/Retire at 62.*smallest/);
  assert.match(bestChoice('cash',compute(base,'cash',{legacy:80000}),62),/no choice/);
  assert.match(bestChoice('cash',compute({...base,inflation:-1},'cash'),62),/could not/);
  assert.equal(bestChoice('pension',orders,62),null);
});

test('W07 A current plan outside the search can win, and a blocked result cannot estimate tax savings',()=>{
  const later={...zero,currentAge:74,retirementAge:77,planThroughAge:77,balanceCash:10000,
    baseExpenses:10000,salaryConfirmed:true,workingExpenses:0};
  const search=p=>compute({...later,...p},'retirement',{legacy:5000});
  const rows=search({});
  assert.deepEqual(rows.map(r=>r.gap),[0,20000,30000]);
  assert.match(bestChoice('retirement',rows,77),/current plan covers expenses through age 77/);
  assert.match(bestChoice('retirement',search({balanceCash:0}),77),/current plan has the smallest/);
  assert.match(bestChoice('retirement',search({balanceCash:30000}),77),/Only your current plan/);
  const blocked={...zero,balanceCash:100000,healthcarePre65:10000,useAcaSubsidyEstimate:true,acaEligible:false,baseExpenses:5000};
  assert.throws(()=>compute(blocked,'harvest',{loss:10000,carry:0,year:2026}),/problem/);
});

test('W06 Actual worker handlers return the full sweep, error and ranking for their own messages',async()=>{
  const messages=[];
  globalThis.self={postMessage:m=>messages.push(structuredClone(m))};
  try{
    await import('../src/ui/stressAnalysis.worker.js');
    const inputs={...base,planThroughAge:61};
    self.onmessage({data:{inputs,range:{id:'returns',from:-5,to:5}}});
    const points=messages.pop().report;
    assert.equal(points.length,11);
    points.forEach((p,i)=>{
      const rate=1+(i-5)/100;
      assert.equal(p.value,i-5);
      assert.equal(p.nominal.total,Math.round((90000*rate-10000)*rate));
      assert.equal(p.real.total,p.nominal.total);
    });
    self.onmessage({data:{inputs,range:{id:'returns',from:0,to:0}}});
    assert.match(messages.pop().error,/exceed/);
    await import('../src/ui/planning.worker.js');
    self.onmessage({data:{inputs,options:{kind:'retirement',legacy:0}}});
    assert.deepEqual(messages.pop().rows.map(r=>r.end),[80000,80000,90000]);
    assert.equal(messages.length,0);
  }finally{delete globalThis.self;}
});

import {useEffect, useState} from 'react';
import {compareRoth} from '../finance/rothOptimizer.js';
import {marketplaceStatus} from '../finance/marketplaceStatus.js';
import {fmtMoneyFull as money} from '../finance/engine.js';
import {moneyRole} from './moneyRoles.js';
import {RothSideBySide} from './RothSideBySide.jsx';
import {expenseGap} from './rothAnalysis.js';
import {yearLabel} from './yearLabels.js';
import {EditSummary} from './EditSummary.jsx';

// Translate the optimizer's legacy reason before displaying it.
const reviewReasons=choice=>choice.issues.map(issue=>issue==='Unpaid bills'?expenseGap:issue);

export default function RothOptimizer({inputs, apply, children, showCoverage}) {
  const active = inputs.rothSchedule;
  const manual = inputs.conversionBridge || inputs.conversionMid || inputs.conversionFinal;
  const [editing,setEditing] = useState(false);
  const [open,setOpen] = useState(false);
  const [rate,setRate] = useState(active?.rate ?? 22);
  const [protect,setProtect] = useState(active?.protect ?? true);
  const [report,setReport] = useState(null);
  const [selection,select] = useState('');
  useEffect(()=>{
    if (!open) return;
    const timer=setTimeout(()=>{
      const result=compareRoth(inputs,rate,protect);
      select('');
      setReport({...result,inputs,rate,protect});
    },250);
    return ()=>clearTimeout(timer);
  },[inputs,rate,protect,open]);
  const ready = report?.inputs===inputs && report.rate===rate && report.protect===protect;
  const best=report?.best;
  const base=report?.choices[0];
  const current=report?.choices.find(c=>c.name===(active?.amounts?'Current schedule':'Manual settings')) || base;
  const view=report?.choices.find(c=>c.name===selection) || best || base;
  function applyChoice(choice) {
    apply(choice.amounts ? {name:choice.name,amounts:choice.amounts,rate,protect}:null);
    setEditing(!choice.amounts);
    setOpen(false);
  }
  return <div className="col-span-full min-w-0 space-y-3 text-sm text-slate-700">
    <p className="help-note">A Roth conversion moves money from a 401(k) or traditional IRA to a Roth IRA. You generally pay income tax on the untaxed portion now. The planner uses workplace funds first, then your traditional IRA. It leaves inherited accounts out of this comparison.</p>
    {active && <div className="rounded-lg bg-indigo-50 p-3">
      <strong>In your plan now · {active.name}</strong>
      <p>These amounts stay the same until you choose new ones. Compare again if you change your plan.</p>
      <details><summary>Amounts at today’s prices</summary>
        {Object.entries(active.amounts).map(([age,value])=><div key={age}>{yearLabel(inputs.projectionStartYear+Number(age)-inputs.currentAge,inputs)} · <span data-money={moneyRole(value,'transfer')}>{money(value)}</span></div>)}
        All other ages · $0
      </details>
    </div>}
    {!active && <strong className="block">In your plan now · {manual?'Your own amounts':'Not moving any money'}</strong>}
    <div className="flex flex-wrap items-center gap-4">
    <button type="button" className="primary-action" data-collapse-on-visit aria-expanded={open} onClick={()=>{select('');setEditing(false);setOpen(!open)}}>{open?'Close comparison':'Compare Roth options'}</button>
      <button type="button" className="underline" onClick={()=>applyChoice({name:'No conversions',amounts:{}})}>Don’t move any money</button>
      <button type="button" className="underline" onClick={()=>applyChoice({amounts:null})}>{active && manual?'Go back to my own amounts':'Enter my own amounts'}</button>
    </div>
    {editing && !active && !open && <>
      <p className="help-note">Enter how much to move each year, at today’s prices. For example, $10,000 for ages 60 to 64 means $10,000 in each of those years once you retire, until Social Security starts. Leave the rest at $0.</p>
      {children}
    </>}
    {open && <div className="space-y-3 rounded-xl border border-indigo-200 p-4">
      <p>{marketplaceStatus(inputs)} <button type="button" className="underline" onClick={showCoverage}>Check health insurance help</button></p>
      <details><EditSummary>More options · {rate}% tax on what is left</EditSummary>
      <p>What tax rate might apply when you or your heirs withdraw the remaining pre-tax balances? Try a different rate to see whether it changes the comparison.</p>
      <label className="block">Tax rate on remaining 401(k) and IRA balances
        <select className="ml-2 rounded border p-1" value={rate} onChange={e=>setRate(Number(e.target.value))}>
          {[0,10,12,15,20,22,24,28,30,32,35,37,40].map(n=><option key={n} value={n}>{n}%</option>)}
        </select>
      </label>
      <label className="block"><input type="checkbox" checked={protect} onChange={e=>setProtect(e.target.checked)}/> Don’t use the cash I want to keep untouched</label>
      <p className="text-xs">All totals are at today’s prices. Extra money goes to your {inputs.reinvestSurplus ? 'brokerage account' : 'cash'}. You can change that under “Additional contributions and account rules”. SS means Social Security.</p>
      </details>
      {!ready ? <p role="status">Comparing options…</p> : report.message ? <p role="status">{report.message}</p> : <>
        <div className="rounded-lg bg-slate-50 p-3" role="status">
          {best ? <><strong>Highest estimated after-tax portfolio value · {best.name}</strong>
            <p>{best===base?'Converting didn’t improve your estimated after-tax portfolio value in these examples.':money(best.wealth-base.wealth)+' more than leaving the money where it is, after taxes and healthcare.'}</p>
            {best.name.includes('%') && <p>Each year you move enough to reach the top of the {best.name.split(' · ')[0]} federal income tax bracket {best.name.endsWith('before SS')?'before Social Security starts':best.name.endsWith('65 onward')?'from age 65 onward':'throughout retirement'}. The amount can change each year.</p>}
            <p>At today’s prices, this moves <span data-money={moneyRole(best.converted,'transfer')}>{money(best.converted)}</span> to a Roth during retirement. Compared with not moving any money, total taxes are {money(Math.abs(base.taxes-best.taxes))} {best.taxes<=base.taxes?'lower':'higher'} and health costs are {money(Math.abs(base.health-best.health))} {best.health<=base.health?'lower':'higher'}.</p>
            <p>This estimate assumes steady growth. Once you’ve chosen an option, open “Simulate different markets” to see how it holds up when returns vary.</p>
            <button type="button" className="primary-action" onClick={()=>applyChoice(best)}>Use this option</button></> :
            <strong>Each option needs a closer look. Check “What to review” in the table before you change your plan.</strong>}
        </div>
        <label className="block">Compare my plan with
          <select className="block max-w-full rounded border p-2" value={view.name} onChange={e=>select(e.target.value)}>
            {report.choices.map(c=><option key={c.name}>{c.name}</option>)}
          </select>
        </label>
        <RothSideBySide current={current} choice={view} real optimizer/>
        {view.issues.length>0 && <p role="status">{reviewReasons(view).join(' · ')}</p>}
        <details><summary className="cursor-pointer">Compare all options at today’s prices</summary>
        <div className="overflow-x-auto"><table className="w-full text-right text-xs tabular-nums">
          <thead><tr>{['Option','Moved to Roth','Total tax','Healthcare','Money left','What to review'].map(h=><th key={h} className="p-2">{h}</th>)}</tr></thead>
          <tbody>{report.choices.map(c=><tr key={c.name} className={view===c?'bg-indigo-50':'border-t'}>
            <td className="p-2 text-left"><button type="button" className="text-indigo-700 underline" aria-pressed={view===c} onClick={()=>select(c.name)}>{c.name}</button></td>
            <td className="p-2" data-money={moneyRole(c.converted,'transfer')}>{money(c.converted)}</td>
            <td className="p-2" data-money={moneyRole(c.taxes,'out')}>{money(c.taxes)}</td>
            <td className="p-2" data-money={moneyRole(c.health,'out')}>{money(c.health)}</td>
            <td className="p-2">{money(c.wealth)}</td>
            <td className="p-2">{reviewReasons(c).join(', ')||'None'}</td>
          </tr>)}</tbody>
        </table></div>
        <p className="text-xs">A percentage means moving enough to reach the top of that federal tax bracket. The Marketplace and Medicare options keep your income $100 below the limit for health insurance help or extra Medicare charges.</p>
        </details>
        <strong className="block">A closer look · {view.name}</strong>
        {view!==best && best && <button type="button" className="underline" onClick={()=>select('')}>Go back to the best option</button>}
        <p>Help with health insurance {money(view.subsidy)} · Extra Medicare charges <span data-money={moneyRole(view.surcharge,'out')}>{money(view.surcharge)}</span></p>
        <details><summary className="cursor-pointer">Year by year (future dollars)</summary>
          <div className="overflow-x-auto"><table className="w-full text-right text-xs">
          <thead><tr>{['Year and age','Moved to Roth','Tax','Healthcare','Required withdrawals'].map(h=><th key={h}>{h}</th>)}</tr></thead>
          <tbody>{view.rows.filter(r=>r.age>=inputs.retirementAge).map(r=><tr key={r.year}><td>{yearLabel(r.year,r)}</td>
            <td data-money={moneyRole(r.conversion,'transfer')}>{money(r.conversion)}</td>
            <td data-money={moneyRole(r.tax,'out')}>{money(r.tax)}</td>
            <td data-money={moneyRole(r.medicalCost,'out')}>{money(r.medicalCost)}</td>
            <td data-money={moneyRole(r.rmdAmount,'transfer')}>{money(r.rmdAmount)}</td></tr>)}</tbody>
          </table></div>
        </details>
        {view!==best && !view.issues.length && <button type="button" className="underline" onClick={()=>applyChoice(view)}>Use this option instead · {view.name}</button>}
        <p className="text-xs">Choosing an option changes the estimate in your plan. Your money stays in your accounts.</p>
      </>}
    </div>}
  </div>;
}

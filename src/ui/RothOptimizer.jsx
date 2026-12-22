import {useEffect, useState} from 'react';
import {compareRoth} from '../finance/rothOptimizer.js';
import {marketplaceStatus} from '../finance/marketplaceStatus.js';
import {fmtMoneyFull as money} from '../finance/engine.js';

export default function RothOptimizer({inputs, apply, children}) {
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
  const view=report?.choices.find(c=>c.name===selection) || best || base;
  function applyChoice(choice) {
    apply(choice.amounts ? {name:choice.name,amounts:choice.amounts,rate,protect}:null);
    setEditing(!choice.amounts);
    setOpen(false);
  }
  function showCoverage() {
    const group=document.getElementById('individual-marketplace');
    if (!group) return;
    group.closest('details').open=true;
    group.scrollIntoView({block:'center'});
    group.querySelector('input[type=checkbox]')?.focus({preventScroll:true});
  }
  return <div className="col-span-full min-w-0 space-y-3 text-sm text-slate-700">
    <p>Convert from an employer plan, then a traditional IRA, after setting aside required withdrawals. Inherited accounts are excluded. Enter any nondeductible IRA basis under Account rules. Qualified Roth withdrawals are tax-free.</p>
    {active && <div className="rounded-lg bg-indigo-50 p-3">
      <strong>Applied schedule · {active.name}</strong>
      <p>These age-based targets stay fixed until you apply a new comparison. Review after changing your plan.</p>
      <details><summary>Targets in today’s dollars</summary>
        {Object.entries(active.amounts).map(([age,value])=><div key={age}>Age {age} · {money(value)}</div>)}
        All other ages · $0
      </details>
    </div>}
    {!active && <strong className="block">Current plan · {manual?'Manual amounts':'No conversions'}</strong>}
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" className="primary-action" aria-expanded={open} onClick={()=>{select('');setEditing(false);setOpen(!open)}}>{open?'Close comparison':'Recommend a strategy for me'}</button>
      <button type="button" className="underline" onClick={()=>applyChoice({name:'No conversions',amounts:{}})}>Use no conversions</button>
      <button type="button" className="underline" onClick={()=>applyChoice({amounts:null})}>{active && manual?'Restore my manual amounts':'Enter my own amounts'}</button>
    </div>
    {editing && !active && !open && <>
      <p>Enter how much to move each year in today’s dollars. The planner adjusts for inflation. For example, $10,000 at ages 60–64 means $10,000 each year you’re retired in that range until Social Security starts. Leave unused periods at $0.</p>
      {children}
    </>}
    {open && <div className="space-y-3 rounded-xl border border-indigo-200 p-4">
      <p>{marketplaceStatus(inputs)} <button type="button" className="underline" onClick={showCoverage}>Review Marketplace settings</button></p>
      <details><summary className="cursor-pointer">Advanced assumptions · {rate}% estimated tax on remaining savings</summary>
      <p>This rate estimates future tax on balances left at the end of your plan. Change it to see if the recommendation holds. It does not set your conversion bracket.</p>
      <label className="block">Estimated tax on remaining pretax savings
        <select className="ml-2 rounded border p-1" value={rate} onChange={e=>setRate(Number(e.target.value))}>
          {[0,10,12,15,20,22,24,28,30,32,35,37,40].map(n=><option key={n} value={n}>{n}%</option>)}
        </select>
      </label>
      <label className="block"><input type="checkbox" checked={protect} onChange={e=>setProtect(e.target.checked)}/> Avoid further reductions below my cash reserve</label>
      <p className="text-xs">All totals in today’s dollars. Estimated exit tax applies to pretax balances after remaining IRA and annuity basis. Taxable assets stay invested. Every strategy sends surplus to {inputs.reinvestSurplus ? 'brokerage' : 'cash'}. Change that policy under Account rules. Health costs cover retirement. SS means Social Security.</p>
      </details>
      {!ready ? <p role="status">Comparing projections…</p> : report.message ? <p role="status">{report.message}</p> : <>
        <div className="rounded-lg bg-slate-50 p-3" role="status">
          {best ? <><strong>Best estimated wealth among tested schedules · {best.name}</strong>
            <p>{best===base?'No eligible alternative improved on keeping conversions at zero.':money(best.wealth-base.wealth)+' more than no conversions after modeled taxes and healthcare.'}</p>
            {best.name.includes('%') && <p>Target the top of the {best.name.split(' · ')[0]} federal income tax bracket {best.name.endsWith('before SS')?'before Social Security starts':best.name.endsWith('65 onward')?'from age 65 onward':'throughout retirement'}. The amount can change each year.</p>}
            <p>In today’s dollars, this moves {money(best.converted)} to Roth across retirement. Compared with no conversions, estimated lifetime taxes are {money(Math.abs(base.taxes-best.taxes))} {best.taxes<=base.taxes?'lower':'higher'} and health costs are {money(Math.abs(base.health-best.health))} {best.health<=base.health?'lower':'higher'}.</p>
            <p>This funded projection ranks highest among those passing the checks. Run the risk simulation after applying to check market uncertainty.</p>
            <button type="button" className="primary-action" onClick={()=>applyChoice(best)}>Use recommended strategy</button></> :
            <strong>No strategy passed all checks. Review the flags before changing your plan.</strong>}
        </div>
        <details><summary className="cursor-pointer">Compare other strategies in today’s dollars</summary>
        <div className="overflow-x-auto"><table className="w-full text-right text-xs tabular-nums">
          <thead><tr>{['Preview strategy','Converted','Lifetime tax','Health','Ending wealth','Checks'].map(h=><th key={h} className="p-2">{h}</th>)}</tr></thead>
          <tbody>{report.choices.map(c=><tr key={c.name} className={view===c?'bg-indigo-50':'border-t'}>
            <td className="p-2 text-left"><button type="button" className="text-indigo-700 underline" aria-pressed={view===c} onClick={()=>select(c.name)}>{c.name}</button></td>
            {[c.converted,c.taxes,c.health,c.wealth].map((v,i)=><td key={i} className="p-2">{money(v)}</td>)}
            <td className="p-2">{c.issues.join(', ')||'Pass'}</td>
          </tr>)}</tbody>
        </table></div>
        <p className="text-xs">Percentages target the top of a federal ordinary income bracket. Marketplace and Medicare strategies target $100 below the income cutoffs for the premium credit and the first surcharge, respectively. Final benefits depend on eligibility. Amounts depend on withdrawals and available savings.</p>
        </details>
        <strong className="block">Preview · {view.name}</strong>
        {view!==best && best && <button type="button" className="underline" onClick={()=>select('')}>Return to recommended preview</button>}
        <p>Projected Marketplace subsidies {money(view.subsidy)} · Medicare surcharges {money(view.surcharge)}</p>
        <details><summary className="cursor-pointer">Annual projections in future dollars</summary>
          <div className="overflow-x-auto"><table className="w-full text-right text-xs">
            <thead><tr>{['Year','Age','Conversion','Tax','Health','Required withdrawals'].map(h=><th key={h}>{h}</th>)}</tr></thead>
            <tbody>{view.rows.filter(r=>r.age>=inputs.retirementAge).map(r=><tr key={r.year}><td>{r.year}</td><td>{r.age}</td><td>{money(r.conversion)}</td><td>{money(r.tax)}</td><td>{money(r.medicalCost)}</td><td>{money(r.rmdAmount)}</td></tr>)}</tbody>
          </table></div>
        </details>
        {view!==best && !view.issues.length && <button type="button" className="underline" onClick={()=>applyChoice(view)}>Apply alternative · {view.name}</button>}
        <p className="text-xs">Applying changes this projection only. No money moves.</p>
      </>}
    </div>}
  </div>;
}

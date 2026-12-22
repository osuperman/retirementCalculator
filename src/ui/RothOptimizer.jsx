import {useEffect, useState} from 'react';
import {compareRoth} from '../finance/rothOptimizer.js';
import {fmtMoneyFull as money} from '../finance/engine.js';

export default function RothOptimizer({inputs, apply}) {
  const active = inputs.rothSchedule;
  const [open,setOpen] = useState(false);
  const [rate,setRate] = useState(active?.rate ?? 22);
  const [protect,setProtect] = useState(active?.protect ?? true);
  const [report,setReport] = useState(null);
  const [selection,select] = useState('');
  useEffect(()=>{
    if (!open) return;
    const timer=setTimeout(()=>{
      const result=compareRoth(inputs,rate,protect);
      setReport({...result,inputs,rate,protect});
    },250);
    return ()=>clearTimeout(timer);
  },[inputs,rate,protect,open]);
  const ready = report?.inputs===inputs && report.rate===rate && report.protect===protect;
  const best=report?.best;
  const base=report?.choices[0];
  const view=report?.choices.find(c=>c.name===selection) || best || base;
  return <div className="col-span-full min-w-0 space-y-3 text-sm text-slate-700">
    <p>Convert pretax 401(k) or 403(b) savings to a Roth IRA. You pay tax in the conversion year. Qualified withdrawals are tax-free. This model leaves traditional and inherited IRAs out of the conversion source.</p>
    {active && <div className="rounded-lg bg-indigo-50 p-3">
      <strong>Applied schedule · {active.name}</strong>
      <p>These age-based targets stay fixed until you apply a new comparison. Review after changing your plan.</p>
      <details><summary>Targets in today’s dollars</summary>
        {Object.entries(active.amounts).map(([age,value])=><div key={age}>Age {age} · {money(value)}</div>)}
        All other ages · $0
      </details>
      <button type="button" className="underline" onClick={()=>apply(null)}>Restore manual settings</button>
    </div>}
    <button type="button" className="primary-action" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'Close comparison':'Compare Roth strategies'}</button>
    {open && <div className="space-y-3 rounded-xl border border-indigo-200 p-4">
      <p>We use your planner settings, including state taxes, inherited distributions and Medicare surcharges. {inputs.useAcaSubsidyEstimate?'Marketplace subsidies are modeled.':'Marketplace subsidies are off. Enable them in Advanced Tax Model if you expect Marketplace coverage.'}</p>
      <label className="block">Estimated tax on remaining pretax savings
        <select className="ml-2 rounded border p-1" value={rate} onChange={e=>setRate(Number(e.target.value))}>
          {[0,10,12,15,20,22,24,28,30,32,35,37,40].map(n=><option key={n} value={n}>{n}%</option>)}
        </select>
      </label>
      <label className="block"><input type="checkbox" checked={protect} onChange={e=>setProtect(e.target.checked)}/> Avoid further reductions below my cash reserve</label>
      <p className="text-xs">All totals in today’s dollars. Ending wealth subtracts the selected estimated tax on remaining pretax employer, traditional IRA and inherited balances. It assumes no sale of taxable investments. Health costs cover retirement. SS means Social Security.</p>
      {!ready ? <p role="status">Comparing projections…</p> : <>
        <div className="rounded-lg bg-slate-50 p-3" role="status">
          {best ? <><strong>Highest estimated ending wealth · {best.name}</strong>
            <p>{best===base?'No eligible alternative improved on keeping conversions at zero.':money(best.wealth-base.wealth)+' more than no conversions after modeled taxes and healthcare.'}</p>
            <p>First choice among the funded projections that pass the checks below. Run the risk simulation after applying to check market uncertainty.</p></> :
            <strong>No strategy passed all checks. Review the flags before changing your plan.</strong>}
        </div>
        <div className="overflow-x-auto"><table className="w-full text-right text-xs tabular-nums">
          <thead><tr>{['Preview strategy','Converted','Lifetime tax','Health','Ending wealth','Checks'].map(h=><th key={h} className="p-2">{h}</th>)}</tr></thead>
          <tbody>{report.choices.map(c=><tr key={c.name} className={view===c?'bg-indigo-50':'border-t'}>
            <td className="p-2 text-left"><button type="button" className="text-indigo-700 underline" aria-pressed={view===c} onClick={()=>select(c.name)}>{c.name}</button></td>
            {[c.converted,c.taxes,c.health,c.wealth].map((v,i)=><td key={i} className="p-2">{money(v)}</td>)}
            <td className="p-2">{c.issues.join(', ')||'Pass'}</td>
          </tr>)}</tbody>
        </table></div>
        <p className="text-xs">Select a row to review it. Percentages target the top of that federal ordinary income bracket. Actual amounts depend on withdrawals and available employer savings. All retirement and 65 onward can continue after SS begins.</p>
        <strong className="block">Preview · {view.name}</strong>
        <p>Projected Marketplace subsidies {money(view.subsidy)} · Medicare surcharges {money(view.surcharge)}</p>
        <details><summary className="cursor-pointer">Annual projections in future dollars</summary>
          <div className="overflow-x-auto"><table className="w-full text-right text-xs">
            <thead><tr>{['Year','Age','Conversion','Tax','Health','Required withdrawals'].map(h=><th key={h}>{h}</th>)}</tr></thead>
            <tbody>{view.rows.filter(r=>r.age>=inputs.retirementAge).map(r=><tr key={r.year}><td>{r.year}</td><td>{r.age}</td><td>{money(r.conversion)}</td><td>{money(r.tax)}</td><td>{money(r.medicalCost)}</td><td>{money(r.rmdAmount)}</td></tr>)}</tbody>
          </table></div>
        </details>
        {!view.issues.length && <button type="button" className="primary-action" onClick={()=>apply(view.amounts ? {name:view.name,amounts:view.amounts,rate,protect}:null)}>Apply {view.name} to planner</button>}
        <p className="text-xs">Applying changes this projection only. No money moves.</p>
      </>}
    </div>}
    {!active && <p><strong>Manual amounts</strong> · Enter today’s dollars per year. $0 skips a window. Manual conversions stop when Social Security begins.</p>}
  </div>;
}

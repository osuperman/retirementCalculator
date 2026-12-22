import { defaultRmdStartAge } from '../finance/engine.js';

function AccountFields({person, set, couple, year}) {
  const number = (field,label,factor=1) =>
    <label data-review-field={field} className="block">{label}
      <input type="number" min="0" max={factor===100 ? 100 : undefined} step="any"
        className="mt-1 block w-full rounded-lg border border-slate-300 p-2"
        value={person[field]==null?'':Number((person[field]*factor).toFixed(5))}
        onChange={e=>set({[field]:e.target.value==='' && factor===100 ? null : Math.max(0,Number(e.target.value))/factor})}/>
    </label>;
  const check = (field,label) =>
    <label className="block"><input type="checkbox" checked={!!person[field]} onChange={e=>set({[field]:e.target.checked})}/> {label}</label>;
  return <div className="space-y-3">
    <div className="grid gap-3 sm:grid-cols-2">
      {number('tradIraBasis','Unused after-tax traditional IRA basis ($)')}
      <label>Annual contribution growth
        <select className="mt-1 block w-full rounded-lg border border-slate-300 p-2" value={person.contributionGrowth || 'flat'} onChange={e=>set({contributionGrowth:e.target.value})}>
          <option value="flat">Flat dollars</option><option value="inflation">Inflation</option><option value="salary">Salary growth</option>
        </select>
      </label>
      {number('contribTradIra','Nondeductible IRA saving per working year ($)')}
      {number('contribRothIra','Direct Roth IRA saving per working year ($)')}
      {number('contribTaxable','Brokerage saving per working year ($)')}
    </div>
    {person.contribRothIra>0 && check('iraRothEligible','I verified this Roth amount is allowed at my expected income.')}
    {person.pensionIncome>0 && check('pensionNyExempt','My pension qualifies for a full New York exemption. Clear this for a private pension subject to the limited exclusion.')}
    <p>Salary grows with inflation. The growth setting applies to employee contributions, match and extra savings. The shared IRA limit applies to nondeductible deposits first. Unconfirmed direct Roth deposits are excluded. Review future income eligibility each year.</p>
    {couple && <>{check('spouseSoleIra','My spouse is sole beneficiary of my traditional IRA.')}
      {check('spouseSole401k','My spouse is sole beneficiary of my employer plan.')}
      <p>For a spouse more than ten years younger, confirmed accounts use the joint life table.</p></>}
    {person.balanceInherited>0 && (person.inheritedRelationship==='spouse' ?
      check('inheritedSpouseUniform','My inherited plan allows the surviving spouse uniform lifetime election.') :
      check('inheritedEligibleBeneficiary','I verified eligibility to use lifetime distributions for this inherited account.'))}
    {person.useSepp && <>{number('seppRateCeiling','Verified 120% federal mid-term rate (%)',100)}
      <p>New fixed-amortization schedules use the greater of 5% or the eligible rate from either of the two preceding months. Enter an established annual payment for existing schedules.</p></>}
    {person.balanceRoth>0 && !person.rothFirstContributionYear && <p>Unknown first contribution year. This projection assumes {year} as the latest possible start. Enter the actual tax year to refine early withdrawals.</p>}
    {(person.rmdOverride || person.rmdStartAge!==defaultRmdStartAge(person.currentAge,year)) &&
      <button type="button" className="underline text-indigo-700" onClick={()=>set({rmdOverride:false,rmdStartAge:defaultRmdStartAge(person.currentAge,year)})}>Restore statutory RMD age ({defaultRmdStartAge(person.currentAge,year)})</button>}
  </div>;
}

export default function AccountRules({inputs,onChange,rows=[]}) {
  const couple = inputs.mode==='couple';
  const shared = couple ? inputs.couple.shared : inputs;
  const update = (key,changes) => onChange(couple ? {...inputs,couple:{...inputs.couple,[key]:{...inputs.couple[key],...changes}}} : {...inputs,...changes});
  const year=shared.projectionStartYear ?? new Date().getFullYear();
  const deposits = rows.filter(r=>r.additionalSavingsRequested>0);
  return <details data-settings-title="Account rules and savings" className="col-span-full my-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
    <summary className="cursor-pointer font-semibold">Account rules and extra savings</summary>
    <div className="mt-4 space-y-4">
      {(couple ? ['primary','spouse'] : ['individual']).map(key=><fieldset key={key} data-review-owner={key} className="space-y-2">
        {couple && <legend className="font-semibold">{inputs.couple[key].name || (key==='primary'?'Primary':'Spouse')}</legend>}
        <AccountFields person={couple ? inputs.couple[key] : inputs} set={changes=>update(key,changes)} year={year} couple={couple}/>
      </fieldset>)}
      {couple && <label className="block">Brokerage share eligible for a basis adjustment at first death (%)
        <input className="ml-2 rounded border p-1" type="number" min="0" max="100" value={Number(((shared.stepUpShare||0)*100).toFixed(3))} onChange={e=>update('shared',{stepUpShare:Math.max(0,Math.min(100,Number(e.target.value)))/100})}/>
      </label>}
      <label className="block"><input type="checkbox" checked={!!shared.reinvestSurplus} onChange={e=>update('shared',{reinvestSurplus:e.target.checked})}/> Invest retirement surplus in brokerage after taxes. Otherwise keep it in cash.</label>
      {deposits.length>0 && <details><summary>Extra savings by year in nominal dollars</summary>
        <table className="w-full text-right"><thead><tr><th>Year</th><th>Requested</th><th>Credited</th></tr></thead><tbody>
          {deposits.map(r=><tr key={r.year}><td>{r.year}</td><td>{Math.round(r.additionalSavingsRequested)}</td><td>{Math.round(r.additionalSavings)}</td></tr>)}
        </tbody></table>
      </details>}
      <p>Federal tax, savings limits, Social Security earnings limits, Marketplace and Medicare tables through 2027. Later years are estimates. Uses the standard deduction. Confirm New York pension exemptions and review itemization, state changes and beneficiary elections separately. Outside New York, the flat-rate approximation may differ from state rules.</p>
      <p>Brokerage tax drag is an additional annual cost. Reduce it if your explicit ordinary yield already captures those taxes. Realized losses are tracked without modeling tax-loss carryforwards. First-death adjustments use the next opening balance as an estimate.</p>
    </div>
  </details>;
}

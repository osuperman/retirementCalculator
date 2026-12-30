import { yearLabel, ageLabel } from './yearLabels.js';
import { defaultRmdStartAge } from '../finance/engine.js';
import { accountSections } from './accountSections.js';
import { SectionRow } from './SectionRow.jsx';
import { additionalSummary } from './sectionSummaries.js';
import { useContext } from 'react';
import { ReviewLinkContext } from './ReviewContext.js';

function AccountFields({person, set, couple, year,inputs,owner}) {
  const onSetting = useContext(ReviewLinkContext);
  const number = (field,label,factor=1) =>
    <label data-review-field={field} className="block">{label} {field.endsWith("Year") && person[field]>=1900 && ageLabel(person[field],inputs)}
      <input type="number" min="0" max={factor===100 ? 100 : undefined} step="any"
        className="mt-1 block w-full rounded-lg border border-slate-300 p-2"
        value={person[field]==null || (label.includes('($)') && !person[field])?'':Number((person[field]*factor).toFixed(5))}
        onChange={e=>set({[field]:e.target.value==='' && factor===100 ? null : Math.max(0,Number(e.target.value))/factor})}/>
    </label>;
  const check = (field,label) =>
    <label data-review-field={field} className="block"><input type="checkbox" checked={!!person[field]} onChange={e=>set({[field]:e.target.checked})}/> {label}</label>;
  return <div className="space-y-3">
    <div className="grid gap-3 sm:grid-cols-2">
      {number('tradIraBasis','After-tax money in your traditional IRA ($)')}
      <label>How your yearly contributions grow
        <select className="mt-1 block w-full rounded-lg border border-slate-300 p-2" value={person.contributionGrowth || 'flat'} onChange={e=>set({contributionGrowth:e.target.value})}>
          <option value="flat">Same amount every year</option><option value="inflation">Go up with inflation</option><option value="salary">Go up with your salary</option>
        </select>
      </label>
      {number('contribTradIra','Yearly after-tax contributions to a traditional IRA while working ($)')}
      {number('contribRothIra','Yearly contributions to a Roth IRA while working ($)')}
      {number('contribTaxable','Yearly contributions to a brokerage account while working ($)')}
    </div>
    {person.contribRothIra>0 && check('iraRothEligible','I checked that my income lets me add this much to a Roth IRA.')}
    {person.pensionIncome>0 && check('pensionNyExempt','New York does not tax my pension. Clear this box for a private pension with a partial exemption.')}
    <p className="help-note">Your choice affects workplace contributions, your employer’s match and additional contributions. We assume your salary rises with inflation. To include Roth IRA contributions, confirm that your income allows the contribution. Both IRAs share one annual limit. Your plan counts traditional IRA contributions first.</p>
    {couple && <>{check('spouseSoleIra','My spouse is the only person who inherits my traditional IRA.')}
      {check('spouseSole401k','My spouse is the only person who inherits my work plan.')}
      <p className="help-note">Select only the accounts your spouse would inherit in full. If your spouse is more than 10 years younger, this could lower your required withdrawals.</p></>}
    {person.useSepp && <>{number('seppRateCeiling','Federal rate limit you confirmed (120% of the mid-term rate) (%)',100)}
      <p className="help-note">This is for early retirement account payments (SEPP). You can use up to 5%, or this limit if it is higher. Use the rate from one of the two months before payments start.</p></>}
    {person.balanceRoth>0 && !person.rothFirstContributionYear && <p className="help-note">We don’t know when you first put money in a Roth IRA, so we assume {yearLabel(year,inputs)}.{' '}
      <button className="text-action" type="button" onClick={()=>onSetting({owner,fields:['rothFirstContributionYear']})}>Enter first Roth IRA year</button></p>}
    {(person.rmdOverride || person.rmdStartAge!==defaultRmdStartAge(person.currentAge,year)) &&
      <button type="button" className="underline text-indigo-700" onClick={()=>set({rmdOverride:false,rmdStartAge:defaultRmdStartAge(person.currentAge,year)})}>Use the age set by law for required withdrawals ({defaultRmdStartAge(person.currentAge,year)})</button>}
  </div>;
}

export default function AccountRules({inputs,onChange,rows=[]}) {
  const {title,description} = accountSections.additional;
  const couple = inputs.mode==='couple';
  const shared = couple ? inputs.couple.shared : inputs;
  const update = (key,changes) => onChange(couple ? {...inputs,couple:{...inputs.couple,[key]:{...inputs.couple[key],...changes}}} : {...inputs,...changes});
  const year=shared.projectionStartYear ?? new Date().getFullYear();
  const deposits = rows.filter(r=>r.additionalSavingsRequested>0);
  return <details data-settings-title={title} className="col-span-full my-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
    <SectionRow title={title} description={description} section="additional" {...additionalSummary(inputs)}/>
    <div className="mt-4 space-y-4">
      {(couple ? ['primary','spouse'] : ['individual']).map(key=><fieldset key={key} data-review-owner={key} className="space-y-2">
        {couple && <legend className="font-semibold">{inputs.couple[key].name || (key==='primary'?'Primary':'Spouse')}</legend>}
        <AccountFields inputs={inputs} owner={key} person={couple ? inputs.couple[key] : inputs} set={changes=>update(key,changes)} year={year} couple={couple}/>
      </fieldset>)}
      {couple && <label className="block">Share of the brokerage account whose gains become tax-free when one spouse dies (%)
        <input className="ml-2 rounded border p-1" type="number" min="0" max="100" value={Number(((shared.stepUpShare||0)*100).toFixed(3))} onChange={e=>update('shared',{stepUpShare:Math.max(0,Math.min(100,Number(e.target.value)))/100})}/>
      </label>}
      <label className="block"><input type="checkbox" checked={!!shared.reinvestSurplus} onChange={e=>update('shared',{reinvestSurplus:e.target.checked})}/> Invest any extra money in retirement in the brokerage account. Leave this box clear to keep it in cash.</label>
      {deposits.length>0 && <details><summary>Additional contributions by year (future dollars)</summary>
        <table className="w-full text-right"><thead><tr><th>Year</th><th>You asked for</th><th>Counted</th></tr></thead><tbody>
          {deposits.map(r=><tr key={r.year}><td>{yearLabel(r.year,r)}</td><td>{Math.round(r.additionalSavingsRequested)}</td><td>{Math.round(r.additionalSavings)}</td></tr>)}
        </tbody></table>
      </details>}
      <p className="help-note">The planner uses rules through 2027 for taxes, contribution limits, Social Security, health insurance and Medicare. Later years are estimates. Your plan uses the standard deduction and New York tax rules unless you’ve included a move to another state.</p>
      <p className="help-note">We calculate tax on brokerage interest and regular dividends from the income rate in Tax, Roth & HSA settings. The separate reduction in growth covers taxes on trades within the account.</p>
    </div>
  </details>;
}

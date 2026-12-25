import { marketplaceStatus } from './finance/marketplaceStatus.js';
import { NumericField } from './ui/PlannerWorkspace.jsx';
import { useContext, useId } from 'react';
import { ReviewContext } from './ui/ReviewContext.js';
import { fieldReviews } from './ui/reviewModel.js';
const inputClass='mt-1 block w-full rounded border border-slate-300 bg-white p-2 text-sm text-slate-900';

function useDetailFields(values,onChange,owner) {
  const reviews = useContext(ReviewContext);
  const fieldId = useId();
  const pending = key => fieldReviews(reviews, owner, key);
  const attributes = (key, unconfirmed = false) => ({
    id: `${fieldId}-${key}`, 'data-needs-review': pending(key).length > 0 || undefined,
    'aria-describedby': pending(key).length || unconfirmed ? `${fieldId}-${key}-note` : undefined,
  });
  const marker = (key, unconfirmed = false) => pending(key).length
    ? <small id={`${fieldId}-${key}-note`} className="field-review-note">Please check. This affects {pending(key).map(item => item.impact).join('; ')}</small>
    : unconfirmed ? <small id={`${fieldId}-${key}-note`} className="field-unconfirmed-note">Not entered yet</small> : null;
  const startYear=values.projectionStartYear ?? new Date().getFullYear();
  const taxStatus=(key,years)=>years.map(year=><label key={year} className="block text-xs">
    {key==='irmaaApprovedSingleYears'?`Filing status Medicare agreed to use for ${year}`:`How you filed your taxes for ${year}`}
    <select value={values[key]?.[year] ?? ''} className={inputClass} onChange={e=>{
      const next={...values[key]};
      if (e.target.value==='') delete next[year]; else next[year]=Number(e.target.value);
      onChange(key)(next);
    }}>
      <option value="">Same as in this plan</option>
      <option value="0">Married filing jointly</option>
      <option value="1">Single or qualifying survivor</option>
    </select>
  </label>);
  const number=(key,label,nullable=false)=> <label data-review-field={key} className="block text-xs text-slate-700" key={key}>{label}<NumericField {...attributes(key, nullable && values[key] == null)} className={inputClass} min="0" step="any" nullable={nullable} emptyZero={!nullable && label.includes('($)')} data-unconfirmed={nullable && values[key] == null} placeholder={nullable ? 'Not entered' : undefined} value={values[key]} onValue={onChange(key)}/>{marker(key, nullable && values[key] == null)}</label>;
  const select=(key,label,options)=><label data-review-field={key} className="block text-xs text-slate-700" key={key}>{label}<select {...attributes(key, (values[key] ?? options[0][0]) === 'unknown')} className={inputClass} data-unconfirmed={(values[key] ?? options[0][0]) === "unknown"} value={values[key] ?? options[0][0]} onChange={e=>onChange(key)(e.target.value)}>{options.map(([value,text])=><option key={value} value={value}>{text}</option>)}</select>{marker(key, (values[key] ?? options[0][0]) === 'unknown')}</label>;
  const check=(key,label)=><label data-review-field={key} className="flex gap-2 text-xs text-slate-700" key={key}><input {...attributes(key)} type="checkbox" checked={values[key]===true} onChange={e=>onChange(key)(e.target.checked)}/><span>{label}{marker(key)}</span></label>;
  const date=(key,label)=><label data-review-field={key} className="block text-xs text-slate-700" key={key}>{label}<input {...attributes(key)} className={inputClass} type="date" value={values[key] || ''} onChange={e=>onChange(key)(e.target.value)}/>{marker(key)}</label>;
  const percent=(key,label,nullable=false)=><label data-review-field={key} className="block text-xs text-slate-700">{label} (%)
    <NumericField {...attributes(key,nullable && values[key]==null)} className={inputClass} min="0" max="100" step="any" nullable={nullable}
      value={values[key]==null ? null : Number((values[key]*100).toFixed(10))}
      onValue={value=>onChange(key)(value==null ? null : value/100)}/>{marker(key,nullable && values[key]==null)}
  </label>;
  const history=(key,label,years)=><fieldset data-review-field={key} className="space-y-2"><legend className="font-medium text-sm">{label}</legend>{marker(key)}
    {years.map(year=><label className="block text-xs" key={year}>{year}
      <input data-needs-review={pending(key).length>0 && values[key]?.[year]==null || undefined} aria-describedby={pending(key).length ? `${fieldId}-${key}-note` : undefined} className={inputClass}
        type="number" min="0" placeholder="Not entered" value={values[key]?.[year] ?? ''} onChange={e=>{
          const next={...values[key]};
          if (e.target.value==='') delete next[year];
          else next[year]=Number(e.target.value);
          onChange(key)(next);
        }}/>
    </label>)}
  </fieldset>;
  return {date,check,history,marker,number,percent,select,startYear,taxStatus};
}

export function HsaPayments({values,onChange,owner}) {
  const {number,select}=useDetailFields(values,onChange,owner);
  return <details className="my-3">
    <summary>How much can your HSA pay?</summary>
    <div className="financial-group">
        <p className="help-note">These limits set how much of the healthcare costs above can come from your HSA. They add no new bills.</p>
        {number('hsaQualifiedExpenses','Yearly medical bills your HSA can pay, not counting insurance ($)')}
        {number('hsaQualifiedPremiums','Yearly insurance costs your HSA can pay ($)')}
        {select('hsaPremiumType','What kind of insurance is that?',[['none','Regular insurance or Medigap (an HSA can’t pay for this)'],['cobra','COBRA from a past job'],['unemployment','Insurance while getting unemployment pay'],['medicare','Medicare (you are 65 or older)']])}
    </div>
  </details>;
}

export function MarketplaceAssistance({values,onChange,household}) {
  const owner=household?'shared':'individual';
  const {check,number}=useDetailFields(values,onChange,owner);
  return <details className="my-3" data-review-owner={owner}>
    <summary>Help paying for Marketplace insurance{household?' for your household':''}</summary>
    <div className="financial-group">
      {check('useAcaSubsidyEstimate','Estimate help paying for health insurance (before 65)')}
      {check('acaEligible','I don’t have another option that rules out this help, such as an affordable health plan from an employer')}
      <p className="help-note">We use these prices to estimate financial assistance. They add no new bills. The yearly costs above should include the full premium before assistance.</p>
      {number('acaAnnualPremium','Yearly price of your health plan, before any help ($)')}
      {number('acaBenchmarkPremium','Yearly price of the second-cheapest Silver plan in your area ($)')}
      {number('acaCoverageMonths','Months a year you have this insurance (0–12)')}
      {number('acaCoverageYear','Use that number of months only in this year (blank means every year)',true)}
      {household && <>
        {number('primaryPremiumShare','Primary person’s share of the price (0–1)')}
        <p className="help-note">Enter 0.5 to split the price evenly. Each person’s share stops when they join Medicare.</p>
      </>}
      <p role="status" className="help-note">{marketplaceStatus(values)}</p>
    </div>
  </details>;
}

export default function FinancialDetails({values,onChange,household=false,personOnly=false,scope=''}) {
  const owner = household ? 'shared' : personOnly ? scope.toLowerCase() : 'individual';
  const {date,check,history,marker,number,percent,select,startYear,taxStatus}=useDetailFields(values,onChange,owner);
  const title = `${scope || (household ? 'Household' : personOnly ? values.name || 'Owner' : '')}${scope || household || personOnly ? ': ' : ''}Tax and account details`;
  return <details data-review-owner={owner} data-settings-title={title} className="financial-details my-4 rounded border border-slate-200 bg-slate-50 p-3">
    <summary className="cursor-pointer text-sm font-semibold">{title}</summary>
    <p className="help-note">These details make your plan more accurate. Fill in what you know and leave the rest blank. Enter yearly amounts at today’s prices, unless a past year is shown. For medical bills, HSA payments and Marketplace help, open Spending → Healthcare in retirement.</p>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {!household && <>
        <fieldset className="financial-group"><legend>Roth and work accounts</legend>
        {number('rothFirstContributionYear','Year you first put money in a Roth IRA',true)}
        {number('roth401kBasis','Your contributions to the Roth workplace balance in Balances and contributions ($)')}
        {number('roth401kFirstYear','Year you first put Roth money in your work plan',true)}
        {number('priorEmployerWages','What this employer paid you last year ($)',true)}
        {check('rothCatchupAvailable','My work plan lets me make additional Roth contributions after age 50')}
        {check('currentEmployerPlan','My 401k (or similar) is with my current employer')}
        {check('fivePercentOwner','I own more than 5% of the company I work for')}
        </fieldset><fieldset className="financial-group"><legend>HSA eligibility and Medicare dates</legend>
        {select('hsaCoverage','What kind of HSA health plan do you have?',[['unknown','Not entered'],['none','None, I can’t add to an HSA'],['self','High-deductible plan, just me'],['family','High-deductible plan, family']])}
        {number('hsaEligibleMonths','Months a year you can add to an HSA (0–12)')}
        {number('medicareStartYear','Year you join Medicare',true)}
        {number('medicareStartMonth','Month you join Medicare (1–12)')}
        <p className="help-note">Leave the year blank if you will join at 65. If Medicare covers you for earlier months, use the first covered month. You can’t add to an HSA once you join Medicare, and the plan stops adding when you retire.</p>
        {check('hsaPayroll','My HSA contributions come out of my paycheck before tax')}
        </fieldset><fieldset className="financial-group"><legend>Social Security, and if one person dies</legend>
        {number('ssBirthMonth','Birth month (1–12)')}
        {number('ssClaimMonth','Month your Social Security starts (1–12)')}
        {values.ssAge===62 && <>
          {number('ssFirstEligibleMonth','First month you can get Social Security in the year you turn 62 (1–13)',true)}
          <p className="help-note">Leave blank to use the month after your birthday. Enter 13 for January of the next year.</p>
        </>}
        <p className="help-note">Your Social Security estimate may assume you keep working. If you plan to stop earlier, your real benefit may be lower.</p>
        {personOnly && check('ssIncludesSpousal','Do not add a spousal benefit. This person can’t get one, or the amount already includes it')}
        {number('ssPriorWithheldMonths','Months of Social Security already held back because of work, before this plan starts',true)}
        <details data-review-field="ssMonthlyEarnings" className="sm:col-span-2"><summary className="text-sm cursor-pointer">Monthly pay, if you work while getting Social Security</summary>{marker('ssMonthlyEarnings')}
          <p className="help-note">Social Security can be reduced if you work before full retirement age. We spread your pay evenly over the year. If yours is uneven, add a year and enter your pay by month. A blank month counts as no pay.</p>
          {Object.keys(values.ssMonthlyEarnings || {}).map(year=><fieldset key={year} className="my-2 grid grid-cols-3 gap-2"><legend className="text-sm">Pay in {year}</legend>{Array.from({length:12},(_,i)=><label key={i} className="text-xs">Month {i+1}<input className={inputClass} type="number" min="0" value={values.ssMonthlyEarnings[year][i] || ''} onChange={e=>onChange('ssMonthlyEarnings')({...values.ssMonthlyEarnings,[year]:Array.from({length:12},(_,j)=>i===j?Number(e.target.value):values.ssMonthlyEarnings[year][j] || 0)})}/></label>)}</fieldset>)}
          <label className="text-xs">Add a year<input className={inputClass} type="number" placeholder="2026" onBlur={e=>{const year=Number(e.target.value);if(year>=2026 && year<=2150 && !values.ssMonthlyEarnings?.[year])onChange('ssMonthlyEarnings')({...values.ssMonthlyEarnings,[year]:Array(12).fill(0)});}}/></label>
        </details>
        {personOnly && <>
          {number('survivorSsAnnual','Yearly survivor benefit from Social Security ($)',true)}
          {number('survivorSsAge','Age you would start survivor benefits (60–100)')}
          {number('survivorSsMonth','Month they would start (1–12)')}
          <p className="help-note">Survivor benefits can start at 60 at the earliest. The plan pays the larger of this person’s own benefit and the survivor benefit. Leave the amount blank and we estimate it. We don’t cover disability or benefits for children.</p>
        </>}
        {personOnly && number('deathYear','What if this person dies in this year? (optional)',true)}
        {values.deathYear != null && <>
          {number('deathMonth','Month of death (1–12)')}
          {select('spouseInheritance','What happens to this person’s retirement accounts?',[['unknown','Not chosen yet (left out of the plan)'],['own','The surviving spouse takes them over']])}
          {percent('pensionSurvivorFraction','Share of the pension the surviving spouse keeps',true)}
        </>}
        </fieldset><fieldset className="financial-group"><legend>Taking money out early</legend>
        {check('useSepp','Take fixed early payments from a retirement account (SEPP)')}
        {values.useSepp && <>
          {date('birthDate','Date of birth')}{date('seppStartDate','Date of the first payment')}
          {number('seppAccountAmount','Amount in the account used for these payments ($)')}
          {number('seppAnnualPayment','Yearly payment, if payments have already started ($)',true)}
          {check('seppFirstYearProrate','In the first year, count only the months after payments start')}
          {number('seppModificationYear','Year the payments were changed or stopped early (optional)',true)}
          {number('seppRecaptureTax','Penalty tax owed for that change ($)',true)}
          {number('seppRecaptureInterest','Interest owed for that change ($)',true)}
        </>}
        </fieldset><fieldset className="space-y-2 sm:col-span-2"><legend className="text-sm font-medium">Money you already moved to a Roth IRA</legend>
          <p className="help-note">Combine all moves in the same tax year in one row.</p>
          {(values.rothConversions || []).map((v,index)=><div key={index} className="grid grid-cols-3 gap-2">
            {['year','amount','taxableAmount'].map((field)=><label className="text-xs" key={field}>{field==='year'?'Tax year':field==='amount'?'Amount still in the account ($)':'Part you paid tax on when you moved it ($)'}<input className={inputClass} type="number" min="0" value={v[field] || ''} onChange={e=>onChange('rothConversions')((values.rothConversions || []).map((item,i)=>i===index?{...item,[field]:Number(e.target.value)}:item))}/></label>)}
            <button type="button" className="text-left text-xs text-red-700" onClick={()=>onChange('rothConversions')(values.rothConversions.filter((_,i)=>i!==index))}>Remove</button>
          </div>)}
          <button type="button" className="text-xs font-medium text-blue-700" onClick={()=>{
            const rows=values.rothConversions ?? [];
            let year=startYear-1;
            while (year>=1998 && rows.some(row=>row.year===year)) year--;
            if (year>=1998) onChange('rothConversions')([...rows,{year,amount:0,taxableAmount:0}]);
          }}>Add a past move</button>
        </fieldset>
      </>}
      {!personOnly && <>
      <fieldset className="financial-group"><legend>Investment income and Medicare</legend>
      {percent('taxableOrdinaryYield','Interest and regular dividends your brokerage account pays each year')}
      {history('historicalMagi','Your income in past years, used by Medicare (MAGI)',[startYear-2,startYear-1])}
      {taxStatus('irmaaSingleYears',[startYear-2,startYear-1])}
      {history('irmaaApprovedMagi','Lower income Medicare agreed to use, if any',[startYear,startYear+1])}
      {taxStatus('irmaaApprovedSingleYears',[startYear,startYear+1])}
      </fieldset><fieldset className="financial-group"><legend>If one spouse dies</legend>
      {check('qualifyingSurvivingSpouse','The surviving spouse has a dependent child and can use the IRS “qualifying surviving spouse” rates')}
      </fieldset></>}
      {!household && check('inheritedNyEligible','My inherited money came from a workplace retirement plan that New York gives a tax break')}
    </div>
  </details>;
}

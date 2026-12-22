import { marketplaceStatus } from './finance/marketplaceStatus.js';
import { NumericField } from './ui/PlannerWorkspace.jsx';
import { useContext, useId } from 'react';
import { ReviewContext } from './ui/ReviewContext.js';
import { fieldReviews } from './ui/reviewModel.js';
const inputClass='mt-1 block w-full rounded border border-slate-300 bg-white p-2 text-sm text-slate-900';

export default function FinancialDetails({values,onChange,household=false,personOnly=false,scope=''}) {
  const reviews = useContext(ReviewContext);
  const fieldId = useId();
  const owner = household ? 'shared' : personOnly ? scope.toLowerCase() : 'individual';
  const pending = key => fieldReviews(reviews, owner, key);
  const attributes = (key, unconfirmed = false) => ({
    id: `${fieldId}-${key}`, 'data-needs-review': pending(key).length > 0 || undefined,
    'aria-describedby': pending(key).length || unconfirmed ? `${fieldId}-${key}-note` : undefined,
  });
  const marker = (key, unconfirmed = false) => pending(key).length
    ? <small id={`${fieldId}-${key}-note`} className="field-review-note">Needs review: {pending(key).map(item => item.impact).join('; ')}</small>
    : unconfirmed ? <small id={`${fieldId}-${key}-note`} className="field-unconfirmed-note">Unconfirmed</small> : null;
  const startYear=values.projectionStartYear ?? new Date().getFullYear();
  const taxStatus=(key,years)=>years.map(year=><label key={year} className="block text-xs">
    Tax status for {year} {key==='irmaaApprovedSingleYears'?'adjustment':'income'}
    <select value={values[key]?.[year] ?? ''} className={inputClass} onChange={e=>{
      const next={...values[key]};
      if (e.target.value==='') delete next[year]; else next[year]=Number(e.target.value);
      onChange(key)(next);
    }}>
      <option value="">Use modeled filing status</option>
      <option value="0">Married filing jointly</option>
      <option value="1">Single or qualifying survivor</option>
    </select>
  </label>);
  const number=(key,label,nullable=false)=> <label data-review-field={key} className="block text-xs text-slate-700" key={key}>{label}<NumericField {...attributes(key, nullable && values[key] == null)} className={inputClass} min="0" step="any" nullable={nullable} data-unconfirmed={nullable && values[key] == null} placeholder={nullable ? 'Unconfirmed' : undefined} value={values[key]} onValue={onChange(key)}/>{marker(key, nullable && values[key] == null)}</label>;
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
        type="number" min="0" placeholder="Unknown" value={values[key]?.[year] ?? ''} onChange={e=>{
          const next={...values[key]};
          if (e.target.value==='') delete next[year];
          else next[year]=Number(e.target.value);
          onChange(key)(next);
        }}/>
    </label>)}
  </fieldset>;
  const title = `${scope || (household ? 'Household' : personOnly ? values.name || 'Owner' : '')}${scope || household || personOnly ? ': ' : ''}Tax eligibility and account history`;
  return <details data-review-owner={owner} data-settings-title={title} className="financial-details my-4 rounded border border-slate-200 bg-slate-50 p-3">
    <summary className="cursor-pointer text-sm font-semibold">{title}</summary>
    <p className="my-3 text-xs text-slate-600">Amounts are annual, in today’s dollars unless a historical tax year is shown. Blank eligibility facts remain unconfirmed. Healthcare classifications are portions of your existing healthcare budget.</p>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {!household && <>
        <fieldset className="financial-group"><legend>Roth and employer accounts</legend>
        {number('rothFirstContributionYear','First Roth IRA contribution tax year',true)}
        {number('balanceRoth401k','Employer Roth balance ($)')}
        {number('roth401kBasis','Employer Roth after-tax basis ($)')}
        {number('roth401kFirstYear','Employer Roth first contribution year',true)}
        {number('priorEmployerWages','Prior-year wages from this employer ($)',true)}
        {check('rothCatchupAvailable','Employer plan accepts Roth catch-ups')}
        {check('currentEmployerPlan','Traditional employer balance is in the current employer’s plan')}
        {check('fivePercentOwner','Owner is subject to the 5% owner exception to the still-working RMD exemption')}
        </fieldset><fieldset className="financial-group"><legend>HSA and healthcare qualification</legend>
        {select('hsaCoverage','HSA contribution coverage',[['unknown','Unknown'],['none','Not eligible'],['self','Self-only HDHP'],['family','Family HDHP']])}
        {number('hsaEligibleMonths','HSA eligible months per year (0–12)')}
        {number('medicareStartYear','Medicare enrollment year',true)}
        {number('medicareStartMonth','Medicare enrollment month (1–12)')}
        <p className="text-xs">Blank enrollment year assumes age 65. Include retroactive Medicare months. HSA payroll contributions end at enrollment or retirement, whichever comes first.</p>
        {check('hsaPayroll','HSA contributions are through a Section 125 payroll plan')}
        {number('hsaQualifiedExpenses','Qualified medical expenses excluding premiums ($)')}
        {number('hsaQualifiedPremiums','Qualified premium portion ($)')}
        {select('hsaPremiumType','Premium qualification',[['none','Ordinary insurance / Medigap (not eligible)'],['cobra','COBRA continuation'],['unemployment','Coverage while receiving unemployment'],['medicare','Medicare (HSA owner 65+)']])}
        </fieldset><fieldset className="financial-group"><legend>Social Security and survivor benefits</legend>
        {number('ssBirthMonth','Birth month for Social Security (1–12)')}
        {number('ssClaimMonth','First Social Security benefit month (1–12)')}
        {values.ssAge===62 && <>
          {number('ssFirstEligibleMonth','First eligible month in the year you turn 62 (1–13)',true)}
          <p className="text-xs">Blank assumes the month after your birthday. Enter your actual first eligible month if different. Use 13 for next January.</p>
        </>}
        <p className="text-xs">Use your own benefit at full retirement age. Check your SSA estimate against the year you stop working. Future earnings may be included.</p>
        {personOnly && check('ssIncludesSpousal','Skip automatic spousal supplement because it is ineligible or already included')}
        {number('ssPriorWithheldMonths','Pre-projection benefit months withheld for earnings',true)}
        <details data-review-field="ssMonthlyEarnings" className="sm:col-span-2"><summary className="text-sm cursor-pointer">Monthly W-2 earnings for the Social Security test</summary>{marker('ssMonthlyEarnings')}
          <p className="my-2 text-xs">Enter a calendar year to override equal monthly wages. A complete twelve-month entry is required, including zero for months without wages.</p>
          {Object.keys(values.ssMonthlyEarnings || {}).map(year=><fieldset key={year} className="my-2 grid grid-cols-3 gap-2"><legend className="text-sm">{year} covered wages</legend>{Array.from({length:12},(_,i)=><label key={i} className="text-xs">Month {i+1}<input className={inputClass} type="number" min="0" value={values.ssMonthlyEarnings[year][i] ?? 0} onChange={e=>onChange('ssMonthlyEarnings')({...values.ssMonthlyEarnings,[year]:Array.from({length:12},(_,j)=>i===j?Number(e.target.value):values.ssMonthlyEarnings[year][j] || 0)})}/></label>)}</fieldset>)}
          <label className="text-xs">Add calendar year<input className={inputClass} type="number" placeholder="2026" onBlur={e=>{const year=Number(e.target.value);if(year>=2026 && year<=2150 && !values.ssMonthlyEarnings?.[year])onChange('ssMonthlyEarnings')({...values.ssMonthlyEarnings,[year]:Array(12).fill(0)});}}/></label>
        </details>
        {personOnly && <>
          {number('survivorSsAnnual','Your total annual survivor benefit at claim ($)',true)}
          {number('survivorSsAge','Earliest survivor claim age (60–100)')}
          {number('survivorSsMonth','Survivor claim month in that year (1–12)')}
          <p className="text-xs">Payments begin at the later of death, age 60 or your chosen date. A supplied total replaces the automatic survivor estimate. The model uses the larger of your own and survivor amounts. Disability, family maximum and child-in-care cases require a separate review.</p>
        </>}
        {personOnly && number('deathYear','Optional death scenario year',true)}
        {values.deathYear != null && <>
          {number('deathMonth','Death month (1–12)')}
          {select('spouseInheritance','Spousal retirement-account election',[['unknown','Unconfirmed'],['own','Treat as spouse’s own accounts']])}
          {percent('pensionSurvivorFraction','Pension continuation',true)}
        </>}
        </fieldset><fieldset className="financial-group"><legend>Early access and SEPP</legend>
        {check('useSepp','Model an isolated fixed-amortization SEPP account')}
        {values.useSepp && <>
          {date('birthDate','Date of birth for SEPP')}{date('seppStartDate','First SEPP payment date')}
          {number('seppAccountAmount','Amount allocated from IRA / separated employer plan ($)')}
          {number('seppAnnualPayment','Established payment for an existing SEPP ($)',true)}
          {check('seppFirstYearProrate','Prorate the first SEPP calendar year by month')}
          {number('seppModificationYear','Optional SEPP modification year',true)}
          {number('seppRecaptureTax','Calculated historical recapture tax ($)',true)}
          {number('seppRecaptureInterest','Calculated recapture interest ($)',true)}
        </>}
        </fieldset><fieldset className="space-y-2 sm:col-span-2"><legend className="text-sm font-medium">Existing Roth IRA conversions</legend>
          {(values.rothConversions || []).map((v,index)=><div key={index} className="grid grid-cols-3 gap-2">
            {['year','amount','taxableAmount'].map((field)=><label className="text-xs" key={field}>{field==='year'?'Tax year':field==='amount'?'Remaining principal ($)':'Remaining taxable conversion principal ($)'}<input className={inputClass} type="number" min="0" value={v[field] ?? 0} onChange={e=>onChange('rothConversions')((values.rothConversions || []).map((item,i)=>i===index?{...item,[field]:Number(e.target.value)}:item))}/></label>)}
            <button type="button" className="text-left text-xs text-red-700" onClick={()=>onChange('rothConversions')(values.rothConversions.filter((_,i)=>i!==index))}>Remove conversion</button>
          </div>)}
          <button type="button" className="text-xs font-medium text-blue-700" onClick={()=>onChange('rothConversions')([...(values.rothConversions || []),{year:2025,amount:0,taxableAmount:0}])}>Add conversion history</button>
        </fieldset>
      </>}
      {!personOnly && <>
      <fieldset id={household?'household-marketplace':'individual-marketplace'} className="financial-group"><legend>Calendar and Marketplace premium assistance</legend>
      <p className="text-sm sm:col-span-2">You can buy a Marketplace plan at full price without a premium tax credit. These settings estimate help paying premiums before age 65. They do not determine whether you can enroll.</p>
      {check('useAcaSubsidyEstimate','Estimate ACA Subsidy (pre-65)')}
      {check('acaEligible','Assume no other coverage rules out premium assistance, such as an offer of affordable employer coverage that meets minimum standards')}
      <p className="text-xs sm:col-span-2">The planner tests projected income each year. A Roth conversion may reduce the credit. Enter full-year prices before discounts in today’s dollars, even for partial coverage. Multiply monthly prices by 12.</p>
      {number('acaAnnualPremium','Your plan’s annual premium before credits ($)')}
      {number('acaBenchmarkPremium','Annual benchmark premium (second-lowest-cost Silver plan in your area) ($)')}
      {number('acaCoverageMonths','Marketplace coverage months (0–12)')}
      {number('acaCoverageYear','Apply this month cap only in year (blank for every year)',true)}
      {household && <>
        {number('primaryPremiumShare','Primary share of combined Marketplace premiums (0–1)')}
        <p className="text-xs">This share applies to both plan and benchmark premiums. Enter 0.5 for an equal split. Each person’s share stops at Medicare or death.</p>
      </>}
      <p role="status" className="text-sm sm:col-span-2">{marketplaceStatus(values)}</p>
      </fieldset><fieldset className="financial-group"><legend>Investment income and Medicare tax history</legend>
      {percent('taxableOrdinaryYield','Brokerage ordinary dividend/interest yield')}
      {history('historicalMagi','Actual IRMAA lookback MAGI',[startYear-2,startYear-1])}
      {taxStatus('irmaaSingleYears',[startYear-2,startYear-1])}
      {history('irmaaApprovedMagi','Approved IRMAA adjustment MAGI',[startYear,startYear+1])}
      {taxStatus('irmaaApprovedSingleYears',[startYear,startYear+1])}
      </fieldset><fieldset className="financial-group"><legend>Survivor household</legend>
      {number('survivorBaseExpenses','Survivor lifestyle spending ($)',true)}
      {check('qualifyingSurvivingSpouse','Dependent and household requirements for qualifying surviving spouse status are met')}
      </fieldset></>}
      {!household && check('inheritedNyEligible','Inherited income is from a qualifying employment retirement arrangement for NY exclusion')}
    </div>
  </details>;
}

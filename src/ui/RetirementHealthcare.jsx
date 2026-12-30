import { useId } from 'react';
import { HsaPayments, MarketplaceAssistance } from '../FinancialDetails.jsx';
import { fieldLabel } from '../finance/fieldLabels.js';
import { healthcareAmount } from '../finance/policy.js';
import { healthcareCaptions, healthcareDates, monthNames } from './healthcareDates.js';
import { healthcareHeading, healthcareSection } from './navigation.js';
import { SectionRow } from './SectionRow.jsx';
import { healthcareSummary, personName } from './sectionSummaries.js';

function MedicareStart(props) {
  const {person, dates, change, NumberInput} = props;
  const monthHint = useId();
  return <details className="medicare-date">
    <summary>
      <span aria-live="polite">{dates ? <>In your plan, Medicare starts in <strong>{dates.enrollment}</strong></> : 'Check your ages and Medicare start date.'}</span>
      <span className="medicare-edit">Change date</span><span className="medicare-close">Close date settings</span>
    </summary>
    <div className="healthcare-fields">
      <div data-review-field="medicareStartYear">
        <NumberInput label={fieldLabel('medicareStartYear')} searchKey="medicareStartYear"
          value={person.medicareStartYear} onChange={change('medicareStartYear')} nullable wholeRange={[1966,2150]}
          hint="Leave blank to use the year you turn 65."/>
      </div>
      <div>
        <label className="block text-xs" data-review-field="medicareStartMonth">{fieldLabel('medicareStartMonth')}
          <select aria-describedby={monthHint} className="mt-1 block w-full rounded border border-slate-300 bg-white p-2"
            value={person.medicareStartMonth || 1} onChange={event=>change('medicareStartMonth')(Number(event.target.value))}>
            {monthNames.map((month,i)=><option value={i+1} key={month}>{month}</option>)}
          </select>
        </label>
        <p id={monthHint}>Choose the first month Medicare covers you, including any backdated coverage.</p>
      </div>
    </div>
  </details>;
}

const months = count => count === 1 ? '1 month' : count+' months';

export function HealthcareCosts({person, inputs, change, owner, NumberInput}) {
  const dates = healthcareDates(inputs, person);
  const captions = healthcareCaptions(dates);
  const {before, withMedicare, split} = dates ?? {};
  const couple = inputs.mode === 'couple';
  return <fieldset data-review-owner={owner}>
    {couple && <legend>{personName(inputs, owner)}</legend>}
    <MedicareStart {...{person,dates,change,NumberInput}}/>
    <div className="healthcare-fields healthcare-periods">
      <div data-review-field="healthcarePre65">
        <NumberInput label={fieldLabel('healthcarePre65')} searchKey="healthcarePre65" nullable value={healthcareAmount(person,'healthcarePre65')}
          onChange={change('healthcarePre65')} prefix="$" step={1000}
          hint={dates && !before ? <><strong>You can skip this amount.</strong> {captions.healthcarePre65}</> : <>
            {before && <strong>{captions.healthcarePre65}</strong>}{' '}
            Include your share of premiums for coverage such as COBRA or a Marketplace plan. Add what you pay for care and prescriptions.
          </>}/>
      </div>
      <div data-review-field="healthcarePost65">
        <NumberInput label={fieldLabel('healthcarePost65')} searchKey="healthcarePost65" nullable value={healthcareAmount(person,'healthcarePost65')}
          onChange={change('healthcarePost65')} prefix="$" step={500}
          hint={dates && !withMedicare ? <><strong>You can skip this amount.</strong> {captions.healthcarePost65}</> : <>
            {withMedicare && <strong>{captions.healthcarePost65}</strong>}{' '}
            Include Medicare premiums such as Part B, any drug or supplemental coverage and your out-of-pocket costs. We add income-based Medicare charges (IRMAA) separately.
          </>}/>
      </div>
    </div>
    {split && <p className="help-note">In {split.year}, we count {months(split.before)} before Medicare and {months(split.withMedicare)} with Medicare.</p>}
    <HsaPayments values={person} onChange={change} owner={owner}/>
  </fieldset>;
}

export function RetirementHealthcare({inputs, update, updateCouple, household, NumberInput}) {
  const couple = inputs.mode === 'couple';
  const shared = couple ? inputs.couple.shared : inputs;
  return <details className="retirement-healthcare" data-settings-title={healthcareSection}>
    <SectionRow title={healthcareHeading} section="healthcare" {...healthcareSummary(inputs)}/>
    <p>For each period in retirement, enter <strong>a full year of premiums and out-of-pocket costs</strong> in today’s dollars.
      {' '}Enter 0 if you expect no costs. A blank amount counts as $0 in the projection until you enter an estimate.
      {couple && ' Split shared premiums between you so you count them once.'}</p>
    {shared.useAcaSubsidyEstimate && <p className="help-note">Include the full Marketplace premium before Medicare. We subtract estimated premium assistance separately.</p>}
    {(couple ? ['primary','spouse'] : ['individual']).map(owner=>
      <HealthcareCosts key={owner} {...{inputs,owner,NumberInput}} person={couple ? inputs.couple[owner] : inputs}
        change={couple ? key=>updateCouple(owner,key) : update}/>)}
    <details className="healthcare-example">
      <summary>How do I estimate a full year?</summary>
      <p>Multiply your monthly premiums by 12. Add what you expect to pay for the year in deductibles, copays and other medical bills. Here’s an example.</p>
      <p><strong>Before Medicare</strong> · $800 a month for insurance × 12 + $2,400 for care = <strong>$12,000 a year</strong>.</p>
      <p><strong>With Medicare</strong> · $300 a month in premiums × 12 + $2,400 for care = <strong>$6,000 a year</strong>.</p>
      <p>If you’re retired all year and Medicare starts in July, we count six months at each rate. That’s $6,000 plus $3,000, or $9,000 for the year before inflation or other adjustments.</p>
    </details>
    <MarketplaceAssistance values={shared} onChange={household} household={couple}/>
  </details>;
}

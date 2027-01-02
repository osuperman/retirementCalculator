import { useContext, useId } from 'react';
import { HsaPayments, HsaPaymentsHelp, MarketplaceAssistance } from '../FinancialDetails.jsx';
import { fieldLabel } from '../finance/fieldLabels.js';
import { healthcareAmount } from '../finance/policy.js';
import { healthcareCaptions, healthcareDates, monthNames } from './healthcareDates.js';
import { costGroups, healthcareHeading, healthcareHelpSection, healthcareSection } from './navigation.js';
import { ReviewLinkContext } from './ReviewContext.js';
import { ListSection } from './SectionList.jsx';
import { Fold } from './SectionRow.jsx';
import { healthcareSummary, hsaPaymentsSummary, medicareSummary, personName } from './sectionSummaries.js';

const MedicareDate = ({dates}) => <span aria-live="polite">{dates
  ? <>In your plan, Medicare starts in <strong>{dates.enrollment}</strong>.</> : 'Check your ages and Medicare start date.'}</span>;

export function MedicareStart(props) {
  const {person, inputs, change, NumberInput} = props;
  const monthHint = useId();
  return <div className="healthcare-fields">
    <p className="col-span-full"><MedicareDate dates={healthcareDates(inputs, person)}/></p>
    <div data-review-field="medicareStartYear">
      <NumberInput label={fieldLabel('medicareStartYear')} searchKey="medicareStartYear"
        value={person.medicareStartYear} onChange={change('medicareStartYear')} nullable wholeRange={[1966,2150]}
        hint="Leave blank to use the year you turn 65."/>
    </div>
    <div>
      <label className="block text-xs" data-review-field="medicareStartMonth">{fieldLabel('medicareStartMonth')}
        <select aria-describedby={monthHint} className="mt-1 block w-full"
          value={person.medicareStartMonth || 1} onChange={event=>change('medicareStartMonth')(Number(event.target.value))}>
          {monthNames.map((month,i)=><option value={i+1} key={month}>{month}</option>)}
        </select>
      </label>
      <p id={monthHint}>Choose the first month Medicare covers you, including any backdated coverage.</p>
    </div>
  </div>;
}

const include = {
  before: 'Include your share of premiums for coverage such as COBRA or a Marketplace plan. Add what you pay for care and prescriptions.',
  withMedicare: 'Include Medicare premiums such as Part B, any drug or supplemental coverage and your out-of-pocket costs. We add income-based Medicare charges (IRMAA) separately.',
};
const months = count => count === 1 ? '1 month' : count+' months';

export function HealthcareCosts(props) {
  const {person, inputs, change, owner, NumberInput, guide=true} = props;
  const onSetting = useContext(ReviewLinkContext);
  const dates = healthcareDates(inputs, person);
  const captions = healthcareCaptions(dates);
  const {before, withMedicare, split} = dates ?? {};
  const name = inputs.mode === 'couple' && personName(inputs, owner);
  return <fieldset data-review-owner={owner}>
    {name && <legend>{name}</legend>}
    {onSetting && <p className="medicare-date"><MedicareDate dates={dates}/>{' '}
      <button type="button" className="text-action" aria-label={name ? 'Change date for '+name : undefined}
        onClick={()=>onSetting({owner,fields:['medicareStartYear']})}>Change date</button></p>}
    <div className="healthcare-fields healthcare-periods">
      <div data-review-field="healthcarePre65">
        <NumberInput label={fieldLabel('healthcarePre65')} searchKey="healthcarePre65" nullable value={healthcareAmount(person,'healthcarePre65')}
          onChange={change('healthcarePre65')} prefix="$" step={1000}
          hint={dates && !before ? <><strong>You can skip this amount.</strong> {captions.healthcarePre65}</> : <>
            {before && <strong>{captions.healthcarePre65}</strong>}{' '}{guide && include.before}
          </>}/>
      </div>
      <div data-review-field="healthcarePost65">
        <NumberInput label={fieldLabel('healthcarePost65')} searchKey="healthcarePost65" nullable value={healthcareAmount(person,'healthcarePost65')}
          onChange={change('healthcarePost65')} prefix="$" step={500}
          hint={dates && !withMedicare ? <><strong>You can skip this amount.</strong> {captions.healthcarePost65}</> : <>
            {withMedicare && <strong>{captions.healthcarePost65}</strong>}{' '}{guide && include.withMedicare}
          </>}/>
      </div>
    </div>
    {split && <p className="notice">In {split.year}, we count {months(split.before)} before Medicare and {months(split.withMedicare)} with Medicare.</p>}
  </fieldset>;
}

export function RetirementHealthcare({inputs, update, updateCouple, household, NumberInput}) {
  const couple = inputs.mode === 'couple';
  const shared = couple ? inputs.couple.shared : inputs;
  const people = (couple ? ['primary','spouse'] : ['individual']).map(owner=>({owner,
    person:couple ? inputs.couple[owner] : inputs, change:couple ? key=>updateCouple(owner,key) : update}));
  const each = content => people.map(item=><fieldset key={item.owner} data-review-owner={item.owner}>
    {couple && <legend>{personName(inputs,item.owner)}</legend>}
    {content(item)}
  </fieldset>);
  return <>
    <ListSection className="retirement-healthcare" title={healthcareSection} heading={healthcareHeading}
      group={costGroups.after} section="healthcare" {...healthcareSummary(inputs)}>
      <p>For each period in retirement, enter <strong>a full year of premiums and out-of-pocket costs</strong> in today’s dollars.
        {' '}Enter 0 if you expect no costs. A blank amount counts as $0 in the projection until you enter an estimate.
        {couple && ' Costs start when each of you retires. Split shared premiums between you so you count them once.'}</p>
      {shared.useAcaSubsidyEstimate && <p className="notice">Include the full Marketplace premium before Medicare. We subtract estimated premium assistance separately.</p>}
      {couple && <dl className="healthcare-include">
        <div><dt>Before Medicare</dt><dd>{include.before}</dd></div>
        <div><dt>With Medicare</dt><dd>{include.withMedicare}</dd></div>
      </dl>}
      {people.map(item=><HealthcareCosts key={item.owner} guide={!couple} {...{inputs,NumberInput,...item}}/>)}
      <Fold className="healthcare-example" title="How do I estimate a full year?" value="Worked example">
        <p>Multiply your monthly premiums by 12. Add what you expect to pay for the year in deductibles, copays and other medical bills. Here’s an example.</p>
        <p><strong>Before Medicare</strong>: $800 a month for insurance × 12 + $2,400 for care = <strong>$12,000 a year</strong>.</p>
        <p><strong>With Medicare</strong>: $300 a month in premiums × 12 + $2,400 for care = <strong>$6,000 a year</strong>.</p>
        <p>If you’re retired all year and Medicare starts in July, we count six months at each rate. That’s $6,000 plus $3,000, or $9,000 for the year before inflation or other adjustments.</p>
      </Fold>
    </ListSection>
    <ListSection className="retirement-healthcare" title={healthcareHelpSection} group={costGroups.after}
      section="healthcareHelp" {...medicareSummary(inputs)}>
      {each(item=><MedicareStart {...{inputs,NumberInput,...item}}/>)}
      <Fold title="Paying bills from a health savings account (HSA)" {...hsaPaymentsSummary(people.map(item=>item.person))}>
        <HsaPaymentsHelp/>
        {each(({person,change,owner})=><HsaPayments values={person} onChange={change} owner={owner}/>)}
      </Fold>
      <Fold title={'Marketplace premium assistance before Medicare'+(couple ? ' for your household' : '')}
        value={shared.useAcaSubsidyEstimate ? 'Estimated' : 'Not estimated'}>
        <MarketplaceAssistance values={shared} onChange={household} household={couple}/>
      </Fold>
    </ListSection>
  </>;
}

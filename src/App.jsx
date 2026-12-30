import RothOptimizer from './ui/RothOptimizer.jsx';
import PlanningPanel from './ui/PlanningPanel.jsx';
import { PlannerSearch } from './ui/PlannerSearch.jsx';
import { ScrollCue } from './ui/ScrollCue.jsx';
import { BackupCenter, BackupReminder } from './ui/BackupCenter.jsx';
import { RetirementBrief } from './ui/RetirementBrief.jsx';
import { confirmedZeroSpending, hasRetirementSpending } from './ui/planStories.js';
import { healthcareAmount } from './finance/policy.js';
import { NextSteps, RetirementQuestions } from './ui/PlannerTools.jsx';
import { ReadingPreferences } from './ui/ReadingPreferences.jsx';
import { readPreferences, readingKey } from './ui/readingPreferences.js';
import { HelpMenu, PageHelp } from './ui/PageHelp.jsx';
import { PageNavigation } from './ui/PageNavigation.jsx';
import { ExplainNumbers } from './ui/ExplainNumbers.jsx';
import { FinancialGlossary } from './ui/FinancialGlossary.jsx';
import { focusTopic, readView, rememberView } from './ui/learningMode.js';
import { usePlannerTrail } from './ui/PlannerTrail.jsx';
import { confirmAction } from './ui/confirmAction.js';
import { finishFieldEdit, keepTypingLayout } from './ui/finishFieldEdit.js';
import { readDraft, writeDraft } from './ui/reloadDraft.js';
import { SavePrompt } from './ui/SavePrompt.jsx';
import { PlannerPage } from './ui/PlannerPage.jsx';
import { RetirementReports } from './ui/RetirementReports.jsx';
import { MilestoneChart } from './ui/MilestoneChart.jsx';
import { timelineEvents } from './ui/timelineModel.js';
import { MilestoneLabels, ProjectionExplorer, YearAgeAxisTick, YearControls } from './ui/ProjectionExplorer.jsx';
import { ProjectionBlocker } from './ui/ProjectionNotices.jsx';
import { moneyRole } from './ui/moneyRoles.js';
import { MoneyKey } from './ui/MoneyKey.jsx';
import { chartDollars, chartYears } from './ui/projectionView.js';
import { findPageAnchor, pageAnchorStart, planExport } from './ui/pageLinks.js';
import { ageLabel,yearLabel,yearInText,yearTick } from './ui/yearLabels.js';
import { EstatePlanner } from './ui/EstatePlanner.jsx';
import { PropertyDebt } from './ui/PropertyDebt.jsx';
import { AnnualActions } from './ui/AnnualActions.jsx';
import { PlanHistory } from './ui/PlanHistory.jsx';
import { saveDraftTracking, removePlanTracking } from './ui/trackingStore.js';
import { DecisionCenter } from './ui/DecisionCenter.jsx';
import { SpendingGuardrails } from './ui/SpendingGuardrails.jsx';
import ScenarioComparison from './ui/ScenarioComparison.jsx';
import ComparePlans from './ui/ComparePlans.jsx';
import { useDecisionReview } from './ui/useDecisionReview.js';
import { ScenarioCenter } from './ui/ScenarioCenter.jsx';
import { changeScenario, scenarioSnapshot, visiblePlans } from './ui/scenarioLibrary.js';
import { PlanCopyDetails, ForecastSelector, Forecasts, ForecastStrip } from './ui/Forecasts.jsx';
import { applyForecast, editRate, forecastEdits, forecastNames, forecastOutcome, restoreRateDraft } from './ui/forecasts.js';
import { FinancialTimeline } from './ui/FinancialTimeline.jsx';
import { InlineAccounts } from './ui/InlineAccounts.jsx';
import { AccountManager } from './ui/AccountManager.jsx';
import { accountSections, editAccountsTitle } from './ui/accountSections.js';
import { RothExplorer } from './ui/RothExplorer.jsx';
import { RetirementBudget } from './ui/RetirementBudget.jsx';
import { BudgetSourceDialog } from './ui/BudgetSourceDialog.jsx';
import { budgetAnchor, monthFeedback } from './ui/budgetLinks.js';
import { COST_SECTIONS, healthcareSection } from './ui/navigation.js';
import { EventPreviewButton } from './ui/SpendingPreviews.jsx';
import { dollars } from './ui/moneyFormat.js';
import { budgetScale } from './finance/lifestyle.js';
import { SectionRow } from './ui/SectionRow.jsx';
import {
  householdSummary, agesSummary, growthSummary, balancesSummary, reserveSummary, workplaceSummary,
  incomeSummary, pensionSummary, annualSummary, debtsSummary, propertiesSummary, retirementSummary,
  rothSummary, advancedTaxSummary, personTaxSummary, taxReturnSummary, marketSummary, reviewTopics,
} from './ui/sectionSummaries.js';
import { buildReviewItems } from './ui/reviewModel.js';
import { HealthcareDashboard, TaxDashboard } from './ui/CostDashboards.jsx';
import { StressLab } from './ui/StressLab.jsx';
import { scenarioAges } from './ui/scenarioComparison.js';
import CashFlowPanel from './ui/CashFlowPanel.jsx';
import { useSpendingSearch } from './ui/useSpendingSearch.js';
import { RiskBlocked, RiskFixes, RiskRules, RiskSummary, SpendingEstimate } from './ui/AuditSummary.jsx';
import { scaledBudget } from './finance/fundingStatus.js';
import AccountRules from './ui/AccountRules.jsx';
import RiskPanel from './ui/RiskPanel.jsx';
import { CompositionLegend, YearComposition } from './ui/YearComposition.jsx';
import { CompactYearTable } from './ui/CompactYearTable.jsx';
import { FullYearTable } from './ui/FullYearTable.jsx';
import { CoupleOwnerDetailGrid } from './ui/CoupleOwnerDetailGrid.jsx';
import { SidebarResize } from './ui/SidebarResize.jsx';
import { useSidebarSize } from './ui/useSidebarSize.js';
import WorkingBudget, { PlanStartYear } from './ui/WorkingBudget.jsx';
import FinancialDetails from "./FinancialDetails.jsx";
import { RetirementHealthcare } from './ui/RetirementHealthcare.jsx';
import { ChartTooltip, SeriesMark } from "./ui/ChartTooltip.jsx";
import { homeSaleFor, saleColor, saleDash } from './ui/homeSale.js';
import { InheritanceEntry, InheritanceList, InheritanceWarning } from './ui/InheritanceList.jsx';
import { EditSummary } from './ui/EditSummary.jsx';
import { InheritanceNotice, InheritanceAmount } from './ui/InheritanceNotice.jsx';
import { continuationChoices, inheritancesFor } from './ui/inheritance.js';
import { inheritanceTypes, invalidNyExclusion, nyInheritedLimit } from './finance/inheritances.js';
import { SaleNotice, SaleAmount } from './ui/HomeSale.jsx';
import { saleMarker, inheritanceMarkers } from './ui/saleMarker.jsx';
import { RetirementOutlook, CompactOutlook, OutlookActions, OutlookNotices } from './ui/RetirementOutlook.jsx';
import { PlanSetup } from './ui/PlanSetup.jsx';
import { useCompactLayout, usePhoneLayout } from './ui/useCompactLayout.js';
import { buildOutlook, cautionReasons } from './ui/outlookModel.js';
import { PlanStart } from './ui/PlanStart.jsx';
import { samplePlanAction, samplePlanName, startPlan } from './ui/startPlan.js';
import { MarketOutlook } from './ui/MarketOutlook.jsx';
import { accountColor, accountLabel, withdrawalLabel, incomeColor, GAP_FILL, GAP_LABEL } from './ui/accountPalette.js';
import { moneyMetric } from './ui/metricPresentation.js';
import { FundingExplanation } from './ui/FundingExplanation.jsx';
import { NumericField, PlanMenu, WorkspaceNav, ScenarioDialog, SettingsPage, SettingsWorkspace, ReviewPrompt, BaselineControls, ExploreDetails, YearInspector, CompactMetric } from './ui/PlannerWorkspace.jsx';
import { collapseSections, findSection, revealSection, scrollToWorkspaceElement, workspaceScrollOffset } from './ui/revealSection.js';
import { PAGE_TITLES, SETTINGS_PAGES, YEAR_TABLES, spendingSections, rothSettingsTitle } from './ui/navigation.js';
import { captureBaseline, baselineSeries, compareBaseline } from './ui/planComparison.js';
import { hasSettingsChanges } from './ui/saveState.js';
import { browserStorage, openStore, writeStore, STORE_KEY } from './ui/scenarioStore.js';
import { inputError, inputProblem } from './finance/inputValidation.js';
import { fieldLabel, withdrawalOrders } from './finance/fieldLabels.js';
import { isCard } from './finance/entryConflicts.js';
import { AnnualExpenses } from './ui/AnnualExpenses.jsx';
import { chatProfile as buildChatProfile } from './finance/chatFields.js';
import { previewMode } from './ui/householdSetup.js';
import { updatePerson } from './finance/engine.js';
import {
  CASH_STRATEGY_OPTIONS,
  PERSONAL_DEFAULTS, SAMPLE_INPUTS, DEFAULT_INPUTS,
  PROJECTION_START_YEAR,
  bestCashStrategyAlternative,
  buildAppliedInputChanges,
  compareCashStrategies,
  computeShortfallInfo,
  defaultRmdStartAge,
  diagnoseSuccessRate,
  fmtMoney,
  fmtMoneyFull,
  fmtPct,
  generatePlanNarrative,
  getContributionLimits,
  getDisplayInputs,
  isCoupleMode,
  isShortfallYear as hasYearGap,
  normalizeCoupleInputs,
  normalizeInputs,
  parseSettingsText,
  resolveInheritedFinalDistributionYear,
  runSelfTests,
  simulatePlan,
} from "./finance/engine.js";
import { createContext, useContext, useState, useCallback, useMemo, useEffect, useLayoutEffect, useRef, useId } from "react";
import {
  Area,
  
  Bar,
  ComposedChart,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceArea,
  ReferenceLine,
} from "recharts";

const TERM_HELP = {
  aca:
    "Health insurance you buy yourself through the Marketplace (healthcare.gov or your state’s site). You may get help with the price, depending on your income and family size.",
  bco:
    "Some companies let the person who inherits a retirement account keep it invested instead of cashing out. This is called a Beneficiary Continuation Option (BCO). You can withdraw at any age without the 10% early-withdrawal penalty, but you usually still owe income tax, and you must take money out on a schedule. A spouse who moves the account into their own name loses this protection until age 59½.",
  bcoContract:
    "Contract-specific BCO terms are separate from federal beneficiary rules. An Equitable EQUI-VEST Series 201 endorsement may waive withdrawal charges and require final liquidation at the deceased owner's stated age, but an age-based deadline is not universal and must be entered from the actual endorsement.",
  flexibleSpending:
    "After a year when your portfolio value drops a lot, the plan spends less on everyday costs for one year. Set how big the drop and the cut are under “Possible spending and Social Security cuts”.",
  fra:
    "The age you get your full Social Security benefit. It is 66 if you were born from 1943 to 1954, and rises to 67 if you were born in 1960 or later. Start earlier and you get less. Wait, up to age 70, and you get more.",
  hsa:
    "An account for health costs. You pay no tax on money you take out for eligible medical bills.",
  hysa:
    "Money in checking, savings or high-yield savings accounts. It earns the interest rate you enter under “Interest on cash and savings accounts”.",
  irmaa:
    "An extra monthly charge for Medicare if your income is above certain limits. Its official name is IRMAA.",
  magi:
    "The income figure the government uses to decide on Marketplace premium assistance and Medicare surcharges. Its official name is MAGI. Moving money to a Roth raises it.",
  mfj:
    "Married Filing Jointly. Couple mode always uses married-joint brackets and thresholds; Individual mode uses your selected filing status (Single or Married joint).",
  niit:
    "An extra 3.8% tax on investment income when your income is above $250,000 (married filing jointly) or $200,000 (single).",
  rmd:
    "Money you must take out of most pre-tax retirement accounts each year once you reach a certain age. Also called required minimum distributions (RMDs).",
  ruleOf55:
    "If you leave your job in or after the year you turn 55, you can take money from that employer’s 401(k) or 403(b) without the 10% early-withdrawal penalty, if the plan allows it. It does not work for IRAs or accounts from past employers.",
  sepp:
    "A way to take money from a retirement account before 59½ without the 10% penalty. You agree to a fixed payment every year for 5 years or until 59½, whichever is longer. If you break the schedule, you owe the penalties you avoided. Check with a tax professional first. Its official name is SEPP, or rule 72(t).",
};

function TermInfo({ text }) {
  const [state, setState] = useState('closed');
  const isOpen = state !== 'closed';
  const preview = () => setState(current => current === 'closed' ? 'preview' : current);
  const toggle = () => setState(current => current === 'pinned' ? 'closed' : 'pinned');

  return (
    <span
      className="relative ml-1 inline-flex cursor-help select-none align-middle"
      role="button"
      tabIndex={0}
      aria-label={text}
      aria-expanded={isOpen}
      onFocus={preview}
      onBlur={() => setState('closed')}
      onKeyDown={event => {
        if (!['Enter',' ','Escape'].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        if (event.key === 'Escape') setState('closed');
        else if (!event.repeat) toggle();
      }}
      onClick={(event) => {
        // A help control inside a label must not activate its input.
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.focus({preventScroll:true});
        toggle();
      }}
      onMouseEnter={preview}
      onMouseLeave={() => setState(current => current === 'pinned' ? current : 'closed')}
    >
      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-slate-300 bg-white text-[12px] font-bold leading-none text-slate-500">
        ?
      </span>
      <span
        className={`pointer-events-none absolute left-1/2 bottom-full z-50 mb-2 w-64 -translate-x-1/2 rounded-md border border-slate-300 bg-slate-950 px-3 py-2 text-left text-xs font-normal leading-relaxed text-white shadow-lg ${
          isOpen ? "block" : "hidden"
        }`}
        aria-hidden="true"
      >
        {text}
      </span>
    </span>
  );
}

function TermLabel({ children, info }) {
  return (
    <span className="inline-flex items-center">
      {children}
      <TermInfo text={info} />
    </span>
  );
}

const claimAgeRange = [62, 70];
const EditContext = createContext(null);
const BalanceContext = createContext(null);

function BalanceInstructions() {
  return <p className="col-span-full">For each account type, enter one balance or list accounts by name. If you use a list, we calculate the total for you.</p>;
}

function BalanceInput({owner='individual',field,...props}) {
  const context=useContext(BalanceContext);
  return <InlineAccounts key={context.editorKey} {...context} owner={owner} field={field} number={NumberInput}>
    <NumberInput {...props}/>
  </InlineAccounts>;
}

function EditResult({before,now}) {
  if (!before || !now) return null;
  const delta=Math.round(now.ending)-Math.round(before.ending);
  const change=now.gap!==before.gap;
  return <p role="status" className="edit-result">
    {!now.valid ? now.issue || 'Open Things to check to review the estimate.' :
      !now.spending ? 'Add retirement spending to see how long your portfolio could last.' :
      !before.valid || !before.spending || now.start!==before.start || now.end!==before.end ?
        `Your projected portfolio value at the end of ${yearInText(now.end,now.rows)} is ${fmtMoneyFull(now.ending)} in ${now.basis}.` :
      delta ? `You’d have ${fmtMoneyFull(Math.abs(delta))} ${delta>0?'more':'less'} at the end of ${yearInText(now.end,now.rows)} in ${now.basis}.` :
      'Your estimated ending portfolio value is about the same.'}
    {change && now.valid && now.spending && (now.gap ? ' Your plan first falls short in '+yearInText(now.gap,now.rows)+'.' : ' The earlier gap no longer appears.')}
  </p>;
}

function NumberInput({ label, value, onChange, prefix, suffix, step = 1, min, max, error, hint, note = false, info, nullable = false, wholeRange, disabled = false, review, searchKey }) {
  const id = useId();
  const outcome=useContext(EditContext);
  const [before,remember]=useState(null);
  return (
    <div className="mb-3" data-review-field={review?.field}
      onFocus={event=>{if(event.target.id===id) remember({value,outcome});}}
      onBlur={()=>finishFieldEdit(()=>remember(null))}>
      <label htmlFor={id} data-search-key={searchKey} className="block text-xs font-medium text-slate-600 mb-1">
        {info ? <TermLabel info={info}>{label}</TermLabel> : label}
      </label>
      <div className="relative number-entry">
        {prefix && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">
            {prefix}
          </span>
        )}
        <NumericField
          id={id}
          disabled={disabled}
          nullable={nullable}
          emptyZero={prefix==='$' && !nullable}
          wholeRange={wholeRange}
          data-needs-review={review ? true : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={[error && `${id}-error`, review?.noteId, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined}
          value={value}
          onValue={onChange}
          min={min}
          max={max}
          step={step}
          className={`w-full rounded-md border border-slate-300 bg-white text-slate-900 text-sm py-1.5 ${
            prefix ? "has-prefix" : "pl-3"
          } ${
            suffix ? "has-suffix" : "pr-3"
          } focus:border-indigo-500 transition`}
        />
        {suffix && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">
            {suffix}
          </span>
        )}
      </div>
      {error ? <p className="field-error" id={`${id}-error`}>{error}</p>
        : before && before.value!==value && <EditResult before={before.outcome} now={outcome}/>}
      {outcome && /^Year (you expect|the account|they died)/.test(label) && value>=1900 &&
        <p className="help-note">{ageLabel(value,outcome.rows)}</p>}
      {hint && <p id={`${id}-hint`} className={note ? "help-note" : "text-xs text-slate-500 mt-1"}>{hint}</p>}
    </div>
  );
}

function SocialSecurityGrowth({plan, update}) {
  return <NumberInput label="Social Security annual increase (COLA)" suffix="%" nullable step="any"
    value={plan.ssCola == null ? null : Number((plan.ssCola*100).toFixed(8))}
    onChange={value=>update('ssCola')(value == null ? null : value/100)}
    hint="Leave blank to follow inflation. A fixed rate replaces inflation indexing for benefits from the start of the projection." />;
}

function TextInput({ label, value, onChange, hint }) {
  const id = useId();
  return (
    <div className="mb-3">
      <label htmlFor={id} className="block text-xs font-medium text-slate-600 mb-1">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        type="text"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 transition focus:border-indigo-500"
      />
      {hint && <p id={`${id}-hint`} className="text-xs text-slate-500 mt-1">{hint}</p>}
    </div>
  );
}

function InheritanceInputs({ plan, change, years, calendar=plan, children }) {
  const start = plan.projectionStartYear ?? PROJECTION_START_YEAR;
  const end = start + years;
  return <InheritanceList {...{plan,calendar,change,start,end,Section}} heldAccount={children}
    controls={{TextInput,SelectInput,NumberInput}}/>;
}

function CardBalance({ plan, change }) {
  if (plan.propertyDebt?.debts.some(isCard) && !plan.creditCardDebt) return null;
  return <details className="my-3">
    <EditSummary>Combined credit card balance · {fmtMoneyFull(plan.creditCardDebt)}</EditSummary>
    <p>Use one total for all cards or list individual cards under Your loans. With a combined balance, the plan pays from cash and brokerage money first.</p>
    <NumberInput label="Credit card debt" value={plan.creditCardDebt} onChange={change('creditCardDebt')} prefix="$" step={100}/>
    {plan.creditCardDebt>0 && <>
      <PctInput label="Credit card interest rate" value={plan.creditCardApr || 0} onChange={change('creditCardApr')} />
      <NumberInput label="Card payment per year" prefix="$" value={plan.debtAnnualPayment || 0}
        onChange={change('debtAnnualPayment')} hint="Interest applies to the balance left after the first payment. Enter 0 to pay off the rest at once." />
    </>}
  </details>;
}

function Spending({ planning, editorKey, update, updateCouple, onTest, onBudgetPending, onPropertyPending, saveAction }) {
  const { inputs, results, onApply } = planning;
  const couple = inputs.mode === 'couple';
  const plan = getDisplayInputs(inputs);
  const household = couple ? key=>updateCouple('shared', key) : update;
  return <div className="spending-editor">
    <WorkingBudget key={'working'+editorKey} {...{inputs,results,onApply,onTest}} update={household} />
    <h3>In retirement</h3>
    <p>{couple ? 'Everyday costs start when the first of you retires. Healthcare starts separately when each of you retires.' :
      'Everyday costs and healthcare start the month you retire.'}</p>
    <details data-settings-title={spendingSections.lifestyle}>
      <RetirementBudget {...planning} plan={plan} title={spendingSections.lifestyle} summary={retirementSummary(plan)} onPending={onBudgetPending} saveAction={saveAction}/>
    </details>
    <RetirementHealthcare key={'health'+editorKey} {...{inputs,update,updateCouple,household,NumberInput}}/>
    {couple && <details key={'survivor'+editorKey} data-settings-title="Surviving spouse" data-review-owner="shared">
      <SectionRow title="Surviving spouse" section="survivor" owner="shared" {...annualSummary(plan.survivorBaseExpenses)}/>
      <AnnualExpenses {...{inputs,onApply}} field="survivorBaseExpenses"/>
    </details>}
    <h3>Costs that can span both periods</h3>
    <p>Enter each bill once. We use its dates to include it in the right years.</p>
    <EventPreviewButton preview={planning.eventPreview}/>
    <CashFlowPanel key={'costs'+editorKey} {...planning} update={household}>
      <details data-settings-title={spendingSections.debts} data-review-owner={couple?'shared':'individual'}>
        <SectionRow title={spendingSections.debts} section="debts" {...debtsSummary(inputs, results)}/>
        <PropertyDebt debtPage {...planning} onPending={planning.onDebtPending} cardBalance={<CardBalance plan={plan} change={household}/>}/>
      </details>
      <details data-settings-title={spendingSections.property}>
        <SectionRow title={spendingSections.property} {...propertiesSummary(inputs)}/>
        <PropertyDebt {...planning} onPending={onPropertyPending}/>
      </details>
    </CashFlowPanel>
  </div>;
}

// Two views of the same saved age. Use the plan calendar just as the timeline does.
function SocialSecurityTiming({ person, start = PROJECTION_START_YEAR, onChange }) {
  const birthYear = start - person.currentAge;
  const hasCalendar = Number.isInteger(start) && Number.isInteger(person.currentAge);
  return <div className="grid gap-x-4 sm:grid-cols-2">
    <NumberInput label="Year you start Social Security" searchKey="ssYear"
      value={hasCalendar && Number.isInteger(person.ssAge) ? birthYear + person.ssAge : null}
      wholeRange={claimAgeRange.map(age=>birthYear + age)} disabled={!hasCalendar}
      onChange={year=>onChange(year - birthYear)}
      hint={hasCalendar ? "Change the year or the age. They update together." : "Check your age and the first year of your projection."} />
    <NumberInput label="Age you start Social Security" searchKey="ssAge"
      wholeRange={claimAgeRange} value={person.ssAge} onChange={onChange}
      hint="From 62 to 70. Starting later means a bigger payment, but waiting past 70 adds nothing." />
  </div>;
}

function WorkTiming({ person, change }) {
  return <>
    <NumberInput label="First month you are retired (1–12)" hint="We count your pay up to the month before." value={person.retirementMonth || 1}
      onChange={value => change('retirementMonth')(Math.max(1, Math.min(12, Math.round(value))))} />
    {person.currentAge < person.retirementAge && !person.salaryIncome && (person.contrib401k || person.contribHsa || person.contribMatch) > 0 &&
      <p className="text-sm text-amber-800 mb-3">Enter your salary. Without it, we count $0 for your workplace contributions and employer match.</p>}
  </>;
}

function invalidBasis(value) {
  return value!=null && (!Number.isFinite(value) || value<0 || value>1);
}

function BrokerageBasis({value,onChange}) {
  const invalid=invalidBasis(value);
  // An out-of-range value such as 100.001% must never look like a valid 100%.
  return <div data-brokerage-basis="">
    <NumberInput label={fieldLabel('taxableBasisPct')} suffix="%" min={0} max={100} step={0.1}
      value={invalid ? value*100 : Math.round(value*10000)/100}
      onChange={percent=>onChange(percent/100)}
      error={invalid && 'Enter a percentage from 0 to 100 before saving. Enter the account balance in the dollar field above.'}
      hint="Divide your cost basis by the account value and multiply by 100. For example, if your cost basis is $7,000 and the account is worth $10,000, enter 70. The starting assumption is 70%."/>
  </div>;
}

function PctInput({ label, value, onChange, hint, info }) {
  const displayVal = Math.round(value * 10000) / 100;
  return (
    <NumberInput
      label={label}
      value={displayVal}
      onChange={(v) => onChange(v / 100)}
      suffix="%"
      step={0.1}
      hint={hint}
      info={info}
    />
  );
}

function SelectInput({ label, value, onChange, options, hint, info }) {
  const id = useId();
  return (
    <div className="mb-3">
      <label htmlFor={id} className="block text-xs font-medium text-slate-600 mb-1">
        {info ? <TermLabel info={info}>{label}</TermLabel> : label}
      </label>
      <select
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-sm py-1.5 px-2 focus:border-indigo-500 transition"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint && <p id={`${id}-hint`} className="text-xs text-slate-500 mt-1">{hint}</p>}
    </div>
  );
}

function Section({ title, owner, children, ...summary }) {
  const [open, setOpen] = useState(false);
  const sectionId = useId();
  return (
    <section id={sectionId} data-settings-title={title} data-search-owner={owner} className="settings-section">
      <SectionRow as="button" title={title} owner={owner} {...summary}
        onClick={() => setOpen(!open)}
        data-section-toggle
        aria-expanded={open}
        aria-controls={`${sectionId}-body`}
        type="button"
      />
      <div id={`${sectionId}-body`} hidden={!open} className="section-body">{children}</div>
    </section>
  );
}

// Always-visible plan-health banner. Red when the projection runs out of
// money (with the exact age), amber when the plan is tight, slim green
// confirmation when funded. Also included in the printed report.
function PlanStatusBanner({
  shortfall,
  planThroughAge,
  isCouple,
  maxSustainableSpending = null,
  plannedSpending = null,
  zeroFailed = false,
}) {
  if (!shortfall) return null;
  const { status } = shortfall;

  if (status === "danger") {
    const ageLabel =
      shortfall.firstShortfallAge != null
        ? `age ${shortfall.firstShortfallAge}${isCouple ? " (primary)" : ""} — year ${shortfall.firstShortfallYear}`
        : `before age ${planThroughAge}`;
    return (
      <div
        role="alert"
        className="bg-rose-600 text-white px-6 py-4 shadow-md print:bg-white print:text-rose-700 print:border-2 print:border-rose-600 print:rounded print-avoid-break"
      >
        <div className="max-w-[1800px] mx-auto flex items-start gap-3">
          <svg
            className="w-8 h-8 flex-shrink-0 mt-0.5 animate-pulse print:animate-none"
            fill="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 2L1 21h22L12 2zm0 6a1 1 0 0 1 1 1v5a1 1 0 1 1-2 0V9a1 1 0 0 1 1-1zm0 9.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5z" />
          </svg>
          <div>
            <p className="text-lg font-bold leading-tight">
              Your money runs short at {ageLabel}
            </p>
            <p className="text-sm mt-1 text-rose-100 print:text-rose-700">
              Your plan comes up short in {shortfall.shortfallYearCount} {shortfall.shortfallYearCount === 1 ? 'year' : 'years'}
              {shortfall.totalUnmet > 0 ? `, so you’d need about ${fmtMoney(shortfall.totalUnmet)} more in total` : ''}.
              Look at the highlighted years to see where the gap starts. You can try spending less,
              retiring later, changing when Social Security starts or converting less to Roth in those years.
            </p>
            {maxSustainableSpending != null &&
              plannedSpending != null &&
              maxSustainableSpending < plannedSpending && (
                <p className="text-sm mt-1 font-semibold text-white print:text-rose-700">
                  Cutting lifestyle spending by ≈
                  {fmtMoney(plannedSpending - maxSustainableSpending)}/yr (to ≈
                  {fmtMoney(maxSustainableSpending)}) would make your money last to age {planThroughAge}, if nothing else changes.
                </p>
              )}
            {maxSustainableSpending == null && zeroFailed && (
              <p className="text-sm mt-1 font-semibold text-white print:text-rose-700">
                Even with no everyday spending, at least one bill can’t be paid.
              </p>
            )}
            {shortfall.protectedReserveCash > 1000 && (
              <p className="text-sm mt-1 font-semibold text-white print:text-rose-700">
                About {fmtMoney(shortfall.protectedReserveCash)} remains in your protected cash reserve.
                To let the plan use it, select “{fieldLabel('allowReserveAsLastResort')}” under {PAGE_TITLES.accounts} → {editAccountsTitle} → {accountSections.reserve.title}.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (status === "warning") {
    const reasons = cautionReasons(shortfall);
    return (
      <div
        role="alert"
        className="bg-amber-400 text-amber-950 px-6 py-3 shadow print:bg-white print:border-2 print:border-amber-500 print:rounded print-avoid-break"
      >
        <div className="max-w-[1800px] mx-auto flex items-start gap-3">
          <svg
            className="w-6 h-6 flex-shrink-0 mt-0.5"
            fill="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 2L1 21h22L12 2zm0 6a1 1 0 0 1 1 1v5a1 1 0 1 1-2 0V9a1 1 0 0 1 1-1zm0 9.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5z" />
          </svg>
          <div>
            <p className="text-sm font-bold leading-tight">
              Your money lasts to age {planThroughAge} · {reasons.map(item=>item.label).join(' · ')}
            </p>
            <p className="text-xs mt-0.5">
              {reasons.map(item=>item.text).join(' ')} Try a loss early in retirement in “Market crash &amp; other setbacks”.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-emerald-50 border-b border-emerald-200 text-emerald-900 px-6 py-2 print:border print:border-emerald-300 print:rounded print-avoid-break">
      <div className="max-w-[1800px] mx-auto flex items-center gap-2 text-sm">
        <svg
          className="w-4 h-4 text-emerald-600 flex-shrink-0"
          fill="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M9 16.2l-3.5-3.5L4 14.2 9 19.2 20 8.2l-1.4-1.4z" />
        </svg>
        <span>
          On track. Your money lasts to age {planThroughAge}, with{" "}
          {fmtMoney(shortfall.endBalance)} left.
        </span>
      </div>
    </div>
  );
}

function MetricCard({ label, value, sublabel, tone = "neutral" }) {
  const tones = {
    neutral: "text-slate-900",
    good: "text-emerald-600",
    warn: "text-amber-600",
    bad: "text-rose-600",
  };
  return (
    <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
        {label}
      </p>
      <p className={`text-2xl font-bold mt-1 ${tones[tone]}`}>{value}</p>
      {sublabel && (
        <p className="text-xs text-slate-500 mt-1 leading-tight">{sublabel}</p>
      )}
    </div>
  );
}

function PlanNarrative({ narrative }) {
  const toneStyles = {
    good: {
      card: "border-emerald-200 bg-emerald-50",
      badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
      heading: "text-emerald-950",
      text: "text-emerald-900",
    },
    warn: {
      card: "border-amber-200 bg-amber-50",
      badge: "bg-amber-100 text-amber-800 border-amber-200",
      heading: "text-amber-950",
      text: "text-amber-900",
    },
    bad: {
      card: "border-rose-200 bg-rose-50",
      badge: "bg-rose-100 text-rose-800 border-rose-200",
      heading: "text-rose-950",
      text: "text-rose-900",
    },
  };
  const style = toneStyles[narrative.tone] || toneStyles.warn;
  const label =
    narrative.tone === "good"
      ? "Looks strong"
      : narrative.tone === "bad"
        ? "Needs attention"
        : "Watch closely";

  return (
    <section className={`rounded-lg border p-5 shadow-sm print:shadow-none ${style.card}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Summary
          </p>
          <h2 className={`mt-1 text-xl font-bold ${style.heading}`}>
            {narrative.headline}
          </h2>
        </div>
        <span
          className={`inline-flex w-fit items-center rounded border px-2.5 py-1 text-xs font-semibold ${style.badge}`}
        >
          {label}
        </span>
      </div>

      <div className={`mt-4 space-y-3 text-sm leading-relaxed ${style.text}`}>
        {narrative.reasons.map((reason, idx) => (
          <p key={idx}>{reason}</p>
        ))}
      </div>

      {narrative.watchItems.length > 0 && (
        <div className="mt-4 rounded-md border border-white/70 bg-white/70 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            What to watch
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {narrative.watchItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

// ============================================================
// SettingsImport — modal dialog: paste an exported settings block to fill in
// every matching field at once. Opened from the "Load from text…" toolbar
// button so it's discoverable regardless of the active tab or scroll position.
// ============================================================
function SkippedImportLines({text, skipped, onEdit}) {
  // Keep a long or unrelated file from rendering thousands of links at once.
  // Match labels in source order so repeated labels point to different lines.
  const [limit,setLimit] = useState(6);
  const lines = text.split('\n');
  let from = 0;
  return <>
    <ul>{skipped.slice(0,limit).map(({label,reason},index)=>{
      let line;
      while (from<lines.length) {
        const value = lines[from++];
        const colon = value.indexOf(':');
        if (colon>=0 && value.slice(0,colon).trim()===label && value.slice(colon+1).trim()) {
          line = from-1;
          break;
        }
      }
      return <li key={index} className="[overflow-wrap:anywhere]">
        <button type="button" className="underline font-semibold py-2" onClick={()=>onEdit(line)}>
          Edit {line!=null ? 'line '+(line+1) : 'settings'}{label && ' · '+(label.length>80 ? label.slice(0,80)+'…' : label)}
        </button>
        {' '}{reason==='could not read value' ? 'Check the value and units.' : 'Use the label from the plan export.'}
      </li>;
    })}</ul>
    {skipped.length>limit && <button type="button" className="underline font-semibold py-2" onClick={()=>setLimit(limit+6)}>
      Show more skipped lines ({skipped.length-limit} left)
    </button>}
  </>;
}

function SettingsImport({ open, onClose, onApply, onRestore }) {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const settings = useRef(null);
  const sourceFile = useRef(null);

  // Reset the form each time the dialog is opened so stale text/results from a
  // previous session don't linger.
  useEffect(() => {
    if (open) {
      setText("");
      setResult(null);
      setLoaded(false);
    }
  }, [open]);

  const importRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const onKey = event => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key === 'Tab') {
        const controls = [...importRef.current.querySelectorAll('button:not(:disabled), textarea, input, select')];
        const first = controls[0], last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); previous?.focus(); };
  }, [open, onClose]);
  if (!open) return null;

  function editLine(line) {
    const field = settings.current;
    field.focus();
    if (line == null) return;
    const lines = field.value.split('\n');
    const start = lines.slice(0,line).reduce((sum,value)=>sum+value.length+1,0);
    field.setSelectionRange(start,start+lines[line].length);
  }
  const handleLoad = () => {
    const blank = startPlan(PERSONAL_DEFAULTS);
    const parsed = parseSettingsText(text, blank);
    if (parsed.isCouple && !parsed.completeScenario) {
      setResult({ kind: "couple" });
      return;
    }
    if (parsed.applied.length === 0) {
      const first = parsed.skipped[0];
      if (first?.label==='Scenario data' && !['could not read value','not recognized'].includes(first.reason)) {
        const errors = {
          'Unrecognized scenario':'Choose a plan exported from Retirement Planner.',
          'Incomplete household':'Use a complete plan export that includes both people and their shared settings.',
          'Invalid scenario JSON or financial history':'The plan data is incomplete or unreadable. Try an unedited export of this plan.',
        };
        let backup = false;
        if (text.trimStart().startsWith('{')) {
          try { backup = ['retirement-planner-locked','retirement-planner-backup'].includes(JSON.parse(text)?.format); }
          catch { /* The import parser already reported unreadable data. */ }
        }
        setResult({kind:backup ? 'backup' : 'invalid',reason:errors[first.reason] || first.reason});
      } else setResult({ kind: "empty", skipped: parsed.skipped });
      return;
    }
    onApply(parsed.completeScenario ? parsed.updates : {...blank,...parsed.updates});
    setLoaded(true);
    setResult({
      kind: "ok",
      completeScenario: parsed.completeScenario,
      applied: parsed.applied,
      skipped: parsed.skipped,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 sm:p-8 print:hidden"
      onClick={onClose}
      ref={importRef}
      role="dialog"
      aria-modal="true"
      aria-label="Load settings from text"
    >
      <div
        className="w-full max-w-2xl my-auto bg-white rounded-lg shadow-xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-800">
            Load Settings from Text
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-slate-400 hover:text-slate-700 text-xl leading-none"
          >
            ×
          </button>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 mb-2">
            Choose a file or paste the text from “Export this plan”. Keep the section headings and one
            {' '}<code className="bg-slate-100 px-1 rounded">Label: value</code> per line.
            We open a new plan and leave your saved plans unchanged.
          </p>
          <label className="block text-xs mb-2">Planner text or JSON file
            <input ref={sourceFile} type="file" accept=".txt,.json,text/plain,application/json" className="block mt-1"
              onChange={async event=>{
                const file=event.currentTarget.files?.[0];
                if (!file) return;
                setResult(null);
                setText('');
                try {
                  if (file.size>2_000_000) {
                    setResult({kind:'file',reason:'Choose a single plan file up to 2 MB.'});
                    return;
                  }
                  const value = await file.text();
                  if (!value.trim()) setResult({kind:'file',reason:'The selected file is empty. Choose a plan export or paste your settings.'});
                  else setText(value);
                } catch { setResult({kind:'file',reason:'The file couldn’t be read. Choose another copy or paste your settings.'}); }
              }}/>
          </label>
          <textarea
            ref={settings}
            aria-label="Settings to import"
            aria-describedby={result ? 'import-feedback' : undefined}
            value={text}
            onChange={(e) => { setText(e.target.value); setResult(null); }}
            autoFocus
            placeholder="Paste your plan settings here."
            className="w-full h-64 text-xs font-mono p-2 border border-slate-300 rounded bg-slate-50 text-slate-800"
          />
          <div className="flex items-center gap-3 mt-3">
            <button
              type="button"
              onClick={handleLoad}
              disabled={!text.trim()}
              className="text-xs bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white px-3 py-1.5 rounded font-medium transition"
            >
              Load Settings
            </button>
            {text.trim() && (
              <button
                type="button"
                onClick={() => {
                  setText("");
                  setResult(null);
                }}
                className="text-xs text-slate-500 hover:text-slate-700"
              >
                Clear
              </button>
            )}
            <span className="flex-1" />
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded border border-slate-300 transition"
            >
              {loaded ? "Done" : "Cancel"}
            </button>
          </div>

          {loaded && !result && <p role="status" className="mt-3 text-sm">Choose Load Settings to use your edits. Done keeps the last version you loaded.</p>}
          {result && result.kind !== 'ok' && (
            <div id="import-feedback" role="alert" className="mt-3 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
              <strong>No settings were loaded.</strong>{' '}
              {result.kind==='couple' ? 'For a couple, use Export this plan in the original planner. Include the entire export so we can read both people’s settings.'
                : result.kind==='backup' ? 'This is a complete backup. Choose the file again under Restore from a file to review the plans before adding them.'
                : result.kind==='empty' ? 'Use one “Label: value” per line, then choose Load Settings again.'
                : result.reason}
              {!!result.skipped?.length && <SkippedImportLines text={text} skipped={result.skipped} onEdit={editLine}/>}
              <div className="flex gap-4 flex-wrap">
                {result.kind!=='backup' && <button type="button" className="underline font-semibold py-2" onClick={()=>sourceFile.current.click()}>Choose another file</button>}
                {['backup','file'].includes(result.kind) && <button type="button" className="underline font-semibold py-2" onClick={()=>{onClose();onRestore();}}>Restore from a file →</button>}
                {!result.skipped?.length && result.kind!=='backup' && <button type="button" className="underline font-semibold py-2" onClick={()=>editLine()}>Edit settings text</button>}
              </div>
            </div>
          )}
          {result?.kind === "ok" && (
            <div id="import-feedback" className="mt-3 text-sm">
              <p role="status" className="font-semibold">
                {result.completeScenario ? 'Loaded the whole plan' : `Loaded ${result.applied.length} setting${result.applied.length === 1 ? '' : 's'} into a new plan`}. Choose Done to review it, then Save plan to keep it.
              </p>
              {result.skipped.length > 0 && (
                <div role="alert" className="mt-2 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900">
                  Skipped {result.skipped.length} {result.skipped.length===1 ? 'line' : 'lines'}. Correct the text and choose Load Settings again to include {result.skipped.length===1 ? 'it' : 'them'}.
                  <SkippedImportLines text={text} skipped={result.skipped} onEdit={editLine}/>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SettingsExport({ inputs, sourceInputs = inputs }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [plainTextOpen, setPlainTextOpen] = useState(false);

  // Format inputs into grouped rows for display.
  // Keep it aligned with how they appear in the sidebar so it's intuitive.
  const fmtMoney = (v) =>
    v == null ? "—" : "$" + Math.round(v).toLocaleString();
  const fmtPct = (v) => (v == null ? "—" : (v * 100).toFixed(2) + "%");
  const fmtBool = (v) => (v ? "Yes" : "No");
  const fmtNum = (v) => (v == null ? "—" : String(v));

  const budgetAmount = plan => plan.baseExpenses>0 || confirmedZeroSpending(plan) ? fmtMoney(plan.baseExpenses) : 'Not entered';
  const isCoupleExport = isCoupleMode(sourceInputs);
  const coupleExport = isCoupleExport
    ? normalizeCoupleInputs(sourceInputs.couple)
    : null;
  const exportInputs = isCoupleExport ? sourceInputs : inputs;
  const inheritedExportPlanType = exportInputs.inheritedPlanType ||
    (exportInputs.inheritedTaxType === "nonqualified"
      ? "nonqualifiedAnnuity"
      : "qualifiedOther");
  const inheritedExportChargePolicy =
    exportInputs.inheritedWithdrawalChargePolicy || "unknown";
  const inheritedExportDeadline = resolveInheritedFinalDistributionYear({
    payoutRule: exportInputs.inheritedPayoutRule || "lifeExpectancy",
    deathYear: exportInputs.inheritedDeathYear || PROJECTION_START_YEAR,
    deceasedBirthYear: exportInputs.inheritedDeceasedBirthYear || 1965,
    contractMode: exportInputs.inheritedContractFinalDistributionMode || "none",
    contractAge: exportInputs.inheritedContractFinalDistributionAge || 72,
    contractYear: exportInputs.inheritedContractFinalDistributionYear || 0,
  });
  const inheritedExportPlanLabel = {
    "403bTsa": "403(b) TSA / public-school plan",
    ira: "Inherited IRA",
    qualifiedOther: "Other qualified retirement plan",
    nonqualifiedAnnuity: "Nonqualified annuity",
  }[inheritedExportPlanType] || "Other qualified retirement plan";
  const inheritedExportChargeLabel = {
    bcoNoCharge: "BCO endorsement: no withdrawal charge",
    standardContract: "Standard contract schedule - not modeled",
    unknown: "Unknown - verify contract",
  }[inheritedExportChargePolicy] || "Unknown - verify contract";
  const inheritedExportFinalRuleLabel = {
    none: "No contract-specific final deadline",
    ownerAge: `Deceased owner's age ${fmtNum(exportInputs.inheritedContractFinalDistributionAge || 72)}`,
    explicitYear: `Specific calendar year ${fmtNum(exportInputs.inheritedContractFinalDistributionYear || 0)}`,
  }[exportInputs.inheritedContractFinalDistributionMode || "none"] ||
    "No contract-specific final deadline";
  const inheritedExportOwnerRmdLabel = {
    auto: "Auto (infer from years)",
    beforeRbd: "Died before required beginning date",
    onOrAfterRbd: "Died on or after required beginning date",
  }[exportInputs.inheritedOwnerRmdStatus || "auto"] || "Auto (infer from years)";
  const personGroups = (title, person) => {
    const planLabel = person.employerPlanLabel || (title === "Spouse" ? "403b" : "401k");
    return [
      {
        title: `${title} Timing`,
        rows: [
          ["Name", person.name || title],
          [fieldLabel('currentAge'), fmtNum(person.currentAge)],
          [fieldLabel('retirementAge'), fmtNum(person.retirementAge)],
          [fieldLabel('planThroughAge'), fmtNum(person.planThroughAge)],
        ],
      },
      {
        title: `${title} Accounts`,
        rows: [
          ["Employer Plan Label", planLabel],
          [`${planLabel} Balance`, fmtMoney(person.balance401k)],
          ["Traditional IRA", fmtMoney(person.balanceTradIra)],
          ["Roth IRA", fmtMoney(person.balanceRoth)],
          [fieldLabel('rothBasis'), fmtMoney(person.rothBasis || 0)],
          [fieldLabel('balanceHsa'), fmtMoney(person.balanceHsa)],
        ],
      },
      {
        title: `${title} Contributions`,
        rows: [
          [`${planLabel} Employee`, fmtMoney(person.contrib401k)],
          [fieldLabel('contribMatch'), fmtMoney(person.contribMatch)],
          [fieldLabel('contribHsa'), fmtMoney(person.contribHsa)],
        ],
      },
      {
        title: `${title} Income`,
        rows: [
          [fieldLabel('salaryIncome'), fmtMoney(person.salaryIncome || 0)],
          [fieldLabel('partTimeIncome'), fmtMoney(person.partTimeIncome)],
          [fieldLabel('partTimeYears'), fmtNum(person.partTimeYears)],
          [fieldLabel('ssIncome'), fmtMoney(person.ssIncome)],
          [fieldLabel('ssAge'), fmtNum(person.ssAge)],
          [fieldLabel('pensionIncome'), fmtMoney(person.pensionIncome)],
          [fieldLabel('pensionStartAge'), fmtNum(person.pensionStartAge)],
          [fieldLabel('pensionCola'), fmtPct(person.pensionCola)],
          ["NY State Tax Exempt Pension", fmtBool(person.pensionNyExempt !== false)],
        ],
      },
      {
        title: `${title} Strategy`,
        rows: [
          [fieldLabel('rmdStartAge'), fmtNum(person.rmdStartAge || defaultRmdStartAge(person.currentAge))],
          ...(person.rothSchedule?.amounts ? [
            ["Roth strategy",person.rothSchedule.name || "Annual targets"],
            ["Other ages", "$0"],
            ...Object.entries(person.rothSchedule.amounts).map(([age,value])=>["Target at age "+age, fmtMoney(value)]),
          ] : [
            ["Roth Conversion: retirement-59 / Year", fmtMoney(person.conversionBridge)],
            ["Roth Conversion: Ages 60-64 / Year", fmtMoney(person.conversionMid)],
            ["Roth Conversion: 65 until SS / Year", fmtMoney(person.conversionFinal)],
          ]),
          [fieldLabel('healthcarePre65'), healthcareAmount(person,'healthcarePre65') == null ? 'Not entered' : fmtMoney(person.healthcarePre65)],
          [fieldLabel('healthcarePost65'), healthcareAmount(person,'healthcarePost65') == null ? 'Not entered' : fmtMoney(person.healthcarePost65)],
        ],
      },
    ];
  };

  const groups = isCoupleExport ? [
    {
      title: "Plan Type",
      rows: [["Mode", "Married Couple"]],
    },
    {
      title: "Household shared account balances",
      rows: [
        [fieldLabel('balanceCash'), fmtMoney(coupleExport.shared.balanceCash)],
        [fieldLabel('balanceTaxable'), fmtMoney(coupleExport.shared.balanceTaxable)],
        [fieldLabel('taxableBasisPct'), fmtPct(coupleExport.shared.taxableBasisPct)],
        [fieldLabel('creditCardDebt'), fmtMoney(coupleExport.shared.creditCardDebt)],
        [
          fieldLabel('cashStrategy'),
          withdrawalOrders[coupleExport.shared.cashStrategy] || withdrawalOrders.cashFirst,
        ],
        [fieldLabel('cashReserveFloor'), fmtMoney(coupleExport.shared.cashReserveFloor || 0)],
        [
          fieldLabel('allowReserveAsLastResort'),
          fmtBool(coupleExport.shared.allowReserveAsLastResort === true),
        ],
      ],
    },
    {
      title: "Household Spending",
      rows: [
        [fieldLabel('baseExpenses'), budgetAmount(coupleExport.shared)],
        [fieldLabel('householdSize'), fmtNum(coupleExport.shared.householdSize)],
        ["Flexible Spending", fmtBool(coupleExport.shared.flexibleSpending !== false)],
        [fieldLabel('useAcaSubsidyEstimate'), fmtBool(coupleExport.shared.useAcaSubsidyEstimate === true)],
      ],
    },
    {
      title: "Household Returns & Risk",
      rows: [
        [fieldLabel('preReturn'), fmtPct(coupleExport.shared.preReturn)],
        [fieldLabel('postReturn'), fmtPct(coupleExport.shared.postReturn)],
        [fieldLabel('cashReturn'), fmtPct(coupleExport.shared.cashReturn)],
        ["Inflation", fmtPct(coupleExport.shared.inflation)],
        ["Portfolio Volatility", fmtPct(coupleExport.shared.portfolioVolatility)],
        [fieldLabel('taxableAnnualTaxDrag'), fmtPct(coupleExport.shared.taxableAnnualTaxDrag)],
      ],
    },
    ...personGroups("Primary", coupleExport.primary),
    ...personGroups("Spouse", coupleExport.spouse),
  ] : [
    {
      title: "Timing",
      rows: [
        [
          "Filing Status",
          exportInputs.filingStatus === "mfj"
            ? "Married filing jointly"
            : "Single",
        ],
        [fieldLabel('currentAge'), fmtNum(exportInputs.currentAge)],
        [fieldLabel('retirementAge'), fmtNum(exportInputs.retirementAge)],
        [fieldLabel('planThroughAge'), fmtNum(exportInputs.planThroughAge)],
      ],
    },
    {
      title: accountSections.balances.title,
      rows: [
        [fieldLabel('balanceCash'), fmtMoney(exportInputs.balanceCash)],
        [fieldLabel('balanceTaxable'), fmtMoney(exportInputs.balanceTaxable)],
        [fieldLabel('taxableBasisPct'), fmtPct(exportInputs.taxableBasisPct)],
        [fieldLabel('balance401k'), fmtMoney(exportInputs.balance401k)],
        ["Traditional IRA", fmtMoney(exportInputs.balanceTradIra)],
        ["Roth IRA", fmtMoney(exportInputs.balanceRoth)],
        [fieldLabel('rothBasis'), fmtMoney(exportInputs.rothBasis || 0)],
        [fieldLabel('balanceHsa'), fmtMoney(exportInputs.balanceHsa)],
        [fieldLabel('creditCardDebt'), fmtMoney(exportInputs.creditCardDebt)],
      ],
    },
    ...((exportInputs.balanceInherited || 0) > 0
      ? [
          {
            title: "Inherited (BCO)",
            rows: [
              ["Balance", fmtMoney(exportInputs.balanceInherited)],
              [
                "Inherited Plan Type",
                inheritedExportPlanLabel,
              ],
              [
                "Contract / Product",
                exportInputs.inheritedContractLabel || "Not entered",
              ],
              ["Withdrawal-Charge Treatment", inheritedExportChargeLabel],
              [
                "Partial Withdrawal Minimum",
                fmtMoney(exportInputs.inheritedPartialWithdrawalMinimum || 0),
              ],
              ...(inheritedExportPlanType === "nonqualifiedAnnuity"
                ? [["Cost Basis", fmtMoney(exportInputs.inheritedBasis || 0)]]
                : []),
              [
                "Payout Rule",
                exportInputs.inheritedPayoutRule === "tenYear"
                  ? "10-year rule"
                  : "Life expectancy (stretch)",
              ],
              [
                "Relationship to Owner",
                exportInputs.inheritedRelationship === "nonSpouse"
                  ? "Other beneficiary"
                  : "Surviving spouse",
              ],
              ["Year of Owner's Death", fmtNum(exportInputs.inheritedDeathYear)],
              [
                "Owner's Birth Year",
                fmtNum(exportInputs.inheritedDeceasedBirthYear),
              ],
              ["Owner RMD Status", inheritedExportOwnerRmdLabel],
              ["Contract Final Distribution Rule", inheritedExportFinalRuleLabel],
              [
                "Contract Final Distribution Year",
                fmtNum(inheritedExportDeadline.contractDeadline),
              ],
              [
                "Effective Final Distribution Year",
                fmtNum(inheritedExportDeadline.effectiveDeadline),
              ],
              [
                "Contract Source Note",
                exportInputs.inheritedContractSourceNote || "Not entered",
              ],
            ],
          },
        ]
      : []),
    {
      title: accountSections.reserve.title,
      rows: [
        [
          fieldLabel('cashStrategy'),
          withdrawalOrders[exportInputs.cashStrategy] || withdrawalOrders.cashFirst,
        ],
        [fieldLabel('cashReserveFloor'), fmtMoney(exportInputs.cashReserveFloor || 0)],
        [
          fieldLabel('allowReserveAsLastResort'),
          fmtBool(exportInputs.allowReserveAsLastResort === true),
        ],
      ],
    },
    {
      title: "Growth and inflation",
      rows: [
        [fieldLabel('preReturn'), fmtPct(exportInputs.preReturn)],
        [fieldLabel('postReturn'), fmtPct(exportInputs.postReturn)],
        [fieldLabel('cashReturn'), fmtPct(exportInputs.cashReturn)],
        ["Inflation", fmtPct(exportInputs.inflation)],
      ],
    },
    {
      title: "Market ups and downs",
      rows: [
        ["Portfolio Volatility", fmtPct(exportInputs.portfolioVolatility)],
        [fieldLabel('taxableAnnualTaxDrag'), fmtPct(exportInputs.taxableAnnualTaxDrag)],
        ["Flexible Spending", fmtBool(exportInputs.flexibleSpending !== false)],
      ],
    },
    {
      title: accountSections.workplace.title,
      rows: [
        [fieldLabel('contrib401k'), fmtMoney(exportInputs.contrib401k)],
        [fieldLabel('contribMatch'), fmtMoney(exportInputs.contribMatch)],
        [fieldLabel('contribHsa'), fmtMoney(exportInputs.contribHsa)],
      ],
    },
    {
      title: "Spending (Today's $)",
      rows: [
        [fieldLabel('baseExpenses'), budgetAmount(exportInputs)],
        [fieldLabel('healthcarePre65'), healthcareAmount(exportInputs,'healthcarePre65') == null ? 'Not entered' : fmtMoney(exportInputs.healthcarePre65)],
        [fieldLabel('healthcarePost65'), healthcareAmount(exportInputs,'healthcarePost65') == null ? 'Not entered' : fmtMoney(exportInputs.healthcarePost65)],
      ],
    },
    {
      title: "Income",
      rows: [
        [fieldLabel('salaryIncome'), fmtMoney(exportInputs.salaryIncome || 0)],
        [fieldLabel('partTimeIncome'), fmtMoney(exportInputs.partTimeIncome)],
        [fieldLabel('partTimeYears'), fmtNum(exportInputs.partTimeYears)],
        [fieldLabel('ssIncome'), fmtMoney(exportInputs.ssIncome)],
        [fieldLabel('ssAge'), fmtNum(exportInputs.ssAge)],
      ],
    },
    {
      title: "Pension",
      rows: [
        [fieldLabel('pensionIncome'), fmtMoney(exportInputs.pensionIncome)],
        [fieldLabel('pensionStartAge'), fmtNum(exportInputs.pensionStartAge)],
        [fieldLabel('pensionCola'), fmtPct(exportInputs.pensionCola)],
        ["NY State Tax Exempt", fmtBool(exportInputs.pensionNyExempt !== false)],
      ],
    },
    {
      title: "Roth Conversions",
      rows: exportInputs.rothSchedule ? [
        ["Applied strategy", exportInputs.rothSchedule.name],
        ["Other years", "$0"],
        ...Object.entries(exportInputs.rothSchedule.amounts).map(([age, value]) =>
          ["Age " + age + " (today’s dollars)", "$" + value.toLocaleString()]),
      ] : [
        ["Retirement through 59 / Year", fmtMoney(exportInputs.conversionBridge)],
        ["Ages 60-64 / Year", fmtMoney(exportInputs.conversionMid)],
        ["Age 65 until SS / Year", fmtMoney(exportInputs.conversionFinal)],
      ],
    },
    {
      title: "Advanced Tax Model",
      rows: [
        [
          fieldLabel('rmdStartAge'),
          fmtNum(exportInputs.rmdStartAge || defaultRmdStartAge(exportInputs.currentAge)),
        ],
        [
          fieldLabel('useAcaSubsidyEstimate'),
          fmtBool(exportInputs.useAcaSubsidyEstimate === true),
        ],
        [fieldLabel('householdSize'), fmtNum(exportInputs.householdSize)],
      ],
    },
  ];

  const spending = coupleExport?.shared ?? exportInputs;
  for (const [index,item] of (spending.inheritances??[]).entries()) {
    groups.push({title:'Inheritance '+(index+1)+' · '+inheritanceTypes[item.kind],rows:[
      ['Name',item.name || 'Unnamed'],['Receipt date',item.date || 'Not entered'],
      ['Full value',fmtMoney(item.amount)],['Your share',item.share+'%'],['Include in plan',fmtBool(item.included)],
      ...(item.kind==='retirement'?[['Beneficiary arrangement',continuationChoices.find(c=>c.value===item.continuation)?.label],
        ...(item.account!=='annuity'?[['Annual New York exclusion for this account',fmtMoney(nyInheritedLimit(spending,item))]]:[]),
        ['Contract deadline',item.deadline || 'Not entered']]:[]),
      ...(item.kind==='stocks' || (item.kind==='property' && item.action==='sell')?[['Sale date',item.sale || 'Not entered']]:[]),
    ]});
  }
  if (spending.lifestyleBudget?.enabled) {
    const {level,items,phases}=spending.lifestyleBudget;
    const scale=budgetScale(spending);
    groups.push({title:'Retirement budget in today’s dollars',rows:[
      ['Spending level',level==='essential'?'Essentials only':'Essentials and extras'],
      ...items.map((item,i)=>[(i+1)+'. '+item.label+' ('+(item.from ?? 'start')+'–'+(item.to ?? 'end')+')',
        fmtMoney(item.essential*scale)+' essentials / '+fmtMoney(item.desired*scale)+' including extras per month']),
      ...phases.map(p=>['From age '+p.age+' · '+p.label,p.percent+'%']),
    ]});
  }
  const estate=spending.estatePlan;
  if (estate) {
    // Estate rates are already in percentage points. The complete scenario below
    // preserves the exact values for import, including both household modes.
    const amount = dollars.format;
    groups.push({title:'Estate & beneficiaries · today’s dollars',rows:[
      ['Goal for beneficiaries',amount(estate.target)],
      ['Gift to charity',amount(estate.charity)],
      ['Main home value today',amount(estate.homeValue)],
      ['Annual home growth',estate.homeGrowth+'%'],
      ['Tax on deferred funds',estate.exitRate+'%'],
      ['Fixed settlement costs',amount(estate.costs)],
      ['Additional fees',estate.feeRate+'%'],
      ['Investment decline',estate.shock+'%'],
    ]});
    if (estate.beneficiaries.length) groups.push({
      title:'Beneficiary shares',hideInPrint:true,
      rows:estate.beneficiaries.map(({label,percent},i)=>['Beneficiary '+(i+1)+' · '+label.replace(/[\r\n]/g,' '),percent+'%']),
    });
  }

  // Copy the readable settings and the complete scenario together.
  const buildPlainText = () => {
    const lines = ["# Retirement Planner Settings", ""];
    for (const g of groups) {
      lines.push(`## ${g.title}`);
      for (const [label, value] of g.rows) {
        lines.push(`${label}: ${value}`);
      }
      lines.push("");
    }
    lines.push(`Scenario data v2: ${JSON.stringify(normalizeInputs(sourceInputs))}`);
    return lines.join("\n");
  };

  const copyViaTemporaryTextarea = (text) => {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-1000px";
    textarea.style.left = "-1000px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    let succeeded = false;
    try {
      succeeded = document.execCommand("copy");
    } finally {
      document.body.removeChild(textarea);
    }
    return succeeded;
  };

  const handleCopy = async () => {
    const text = buildPlainText();
    setCopyError(false);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else if (!copyViaTemporaryTextarea(text)) {
        throw new Error("Clipboard fallback failed");
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      if (copyViaTemporaryTextarea(text)) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        setCopyError(true);
        setPlainTextOpen(true);
        setTimeout(() => {
          const ta = document.getElementById("settings-export-textarea");
          ta?.focus();
          ta?.select();
        }, 0);
      }
    }
  };

  return (
    <div id="settings-export" className="print-avoid-break">
      <h3 className="hidden print:block font-bold">Current settings</h3>
      <button
        type="button"
        data-collapse-on-visit
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="settings-export-toggle"
      >
        <strong>Current Settings (Copy/Paste)</strong>{' '}
        <span>{sourceInputs.estatePlan?.beneficiaries.length || sourceInputs.couple?.shared?.estatePlan?.beneficiaries.length
          ? 'This plan export includes beneficiary nicknames and shares. Keep it private.'
          : 'Share your setup with someone else or save it for later.'}</span>
      </button>
      {/* Body is always rendered so "Save as PDF" (window.print) captures the
          full settings table even while the section is collapsed on screen:
          `hidden` hides it when closed, `print:block` re-shows it in print. */}
      <div
        className={`bg-white rounded-xl text-slate-900 p-4 ${open ? "" : "hidden print:block"}`}
      >
        <div className="flex justify-end mb-3 print:hidden">
          <button
            type="button"
            onClick={handleCopy}
            className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded font-medium transition"
          >
            {copied ? "✓ Copied!" : "Copy All as Text"}
          </button>
        </div>
        {copyError && (
          <div className="mb-3 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 print:hidden">
            Browser clipboard access was blocked. The plain-text settings are open below; press Ctrl+C to copy the selected text.
          </div>
        )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groups.map((g) => (
              <div
                key={g.title}
                className={`border border-slate-200 rounded overflow-hidden${g.hideInPrint ? ' print:hidden [overflow-wrap:anywhere]' : ''}`}
              >
                <div className="bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 border-b border-slate-200">
                  {g.title}
                </div>
                <table className="w-full text-xs">
                  <tbody>
                    {g.rows.map(([label, value], idx) => (
                      <tr
                        key={idx}
                        className="border-b border-slate-100 last:border-b-0"
                      >
                        <td className="px-3 py-1 text-slate-600">{label}</td>
                        <td className="px-3 py-1 text-right text-slate-900 font-mono">
                          {value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
          <details
            className="mt-4 print:hidden"
            open={plainTextOpen}
            onToggle={(event) => setPlainTextOpen(event.currentTarget.open)}
          >
            <summary className="text-xs text-slate-500 cursor-pointer hover:text-slate-700">
              Show as plain text (for email / chat / manual copy)
            </summary>
            <textarea
              id="settings-export-textarea"
              aria-label="Complete plan export"
              readOnly
              value={buildPlainText()}
              className="mt-2 w-full h-64 text-xs font-mono p-2 border border-slate-300 rounded bg-slate-50 text-slate-800"
              onClick={(e) => e.target.select()}
            />
          </details>
      </div>
    </div>
  );
}

function formatYearAgeLabel(row, isCouple) {
  if (!isCouple) return yearLabel(row.year,row);
  const primary = row.ownerDetails?.primary || {};
  const spouse = row.ownerDetails?.spouse || {};
  const primaryName = primary.name || "Primary";
  const spouseName = spouse.name || "Spouse";
  const primaryAge = Math.round(row.primaryAge ?? row.age);
  const spouseAge = Math.round(row.spouseAge ?? 0);
  return `${row.year} · ${primaryName} age ${primaryAge} · ${spouseName} age ${spouseAge}`;
}

function getSpendableCashBreakdown(row) {
  const ownerDetails = row.ownerDetails || {};
  const primary = ownerDetails.primary || {};
  const spouse = ownerDetails.spouse || {};
  const primaryPlan = primary.employerPlanLabel || "401k";
  const spousePlan = spouse.employerPlanLabel || "403b";
  const incomeItems = [
    [`${primary.name || "Primary"} pension`, primary.pension || 0],
    [`${spouse.name || "Spouse"} pension`, spouse.pension || 0],
    [`${primary.name || "Primary"} Social Security`, primary.ss || 0],
    [`${spouse.name || "Spouse"} Social Security`, spouse.ss || 0],
    ["Salary allocated to the plan", row.wages || 0],
    ["Part-time after payroll tax", row.partTime || 0],
  ];
  const withdrawalItems = [
    [withdrawalLabel('cash'), row.fromCash || 0],
    [withdrawalLabel('taxable'), row.fromTaxable || 0],
    [`${primary.name || "Primary"} ${primaryPlan} withdrawal`, primary.from401k || 0],
    [`${spouse.name || "Spouse"} ${spousePlan} withdrawal`, spouse.from401k || 0],
    [`${primary.name || "Primary"} traditional IRA withdrawal`, primary.fromIra || 0],
    [`${spouse.name || "Spouse"} traditional IRA withdrawal`, spouse.fromIra || 0],
    [`${primary.name || "Primary"} Roth withdrawal`, primary.fromRoth || 0],
    [`${spouse.name || "Spouse"} Roth withdrawal`, spouse.fromRoth || 0],
    ...[primary,spouse].flatMap((person,index) => {
      const owner = person.name || (index ? "Spouse" : "Primary");
      const taxable = person.taxableHsaWithdrawal || 0;
      return [[`${owner} HSA healthcare use`, (person.hsaWithdrawal || 0) - taxable],
        [`${owner} taxable HSA withdrawal`, taxable]];
    }),
  ];
  const transferItems = [
    [`${primary.name || "Primary"} ${primaryPlan} -> ${primary.name || "Primary"} Roth`, primary.conversion || 0],
    [`${spouse.name || "Spouse"} ${spousePlan} -> ${spouse.name || "Spouse"} Roth`, spouse.conversion || 0],
  ];
  const total = (items) => items.reduce((sum, [, value]) => sum + (value || 0), 0);
  const other = row.grossWithdrawal - total(withdrawalItems);
  if (other > 2) withdrawalItems.push(["Other distributions", other]);
  const difference = total(incomeItems) + row.grossWithdrawal - row.spending - row.tax;
  return {
    incomeItems: incomeItems.filter(([, value]) => value > 0),
    withdrawalItems: withdrawalItems.filter(([, value]) => value > 0),
    transferItems: transferItems.filter(([, value]) => value > 0),
    incomeTotal: total(incomeItems),
    withdrawalTotal: row.grossWithdrawal,
    difference,
    transferTotal: total(transferItems),
    spendingUses: (row.spending || 0) + (row.tax || 0),
  };
}

function CompactMoneyList({ items, role }) {
  if (!items.length) return <span className="text-slate-400">-</span>;
  return (
    <div className="space-y-0.5">
      {items.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-3">
          <span className="truncate text-slate-500">{label}</span>
          <span data-money={moneyRole(value,role)} className="shrink-0 font-mono text-slate-800">{fmtMoney(value)}</span>
        </div>
      ))}
    </div>
  );
}

function SpendableCashLedger({ rows }) {
  if (!rows.length) return null;
  return (
    <div className="mt-5 overflow-hidden rounded-lg border border-slate-200">
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h3 className="text-sm font-bold text-slate-900">Spendable Cash Flow</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Income and withdrawals become cash available for spending. Roth transfers are shown separately because they move money between accounts and are not spendable cash.
        </p>
      </div>
      <div className="max-h-[420px] overflow-auto">
        <table className="w-full min-w-[1180px] text-xs">
          <thead className="sticky top-0 bg-white shadow-sm">
            <tr className="border-b border-slate-200">
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Year / Ages</th>
              <th className="px-3 py-2 text-right font-semibold text-emerald-700">Income Cash</th>
              <th className="px-3 py-2 text-right font-semibold text-sky-700">Withdrawal Cash</th>
              <th className="px-3 py-2 text-right font-semibold text-rose-700">Spending + Tax</th>
              <th className="px-3 py-2 text-right font-semibold text-indigo-700">Non-Spending Transfers</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const breakdown = getSpendableCashBreakdown(row);
              return (
                <tr key={row.year} className="border-b border-slate-100 align-top hover:bg-slate-50">
                  <td className="px-3 py-3 font-semibold text-slate-900">
                    {formatYearAgeLabel(row, true)}
                    {row.homeSale && <SaleAmount sale={row.homeSale}/>}
                    <InheritanceAmount deposit={row.inheritanceDeposit}/>
                  </td>
                  <td className="px-3 py-3">
                    <CompactMoneyList items={breakdown.incomeItems} role="in" />
                    <div className="mt-1 text-right font-mono font-semibold" data-money={moneyRole(breakdown.incomeTotal,'in')}>
                      {fmtMoney(breakdown.incomeTotal)}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <CompactMoneyList items={breakdown.withdrawalItems} role="transfer" />
                    <div className="mt-1 text-right font-mono font-semibold" data-money={moneyRole(breakdown.withdrawalTotal,'transfer')}>
                      {fmtMoney(breakdown.withdrawalTotal)}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right font-mono font-semibold">
                    <span data-money={moneyRole(breakdown.spendingUses,'out')}>{fmtMoney(breakdown.spendingUses)}</span>
                    {Math.abs(breakdown.difference)>1 && <div className="text-xs font-normal text-slate-600">
                      {breakdown.difference>0 ? 'Surplus' : 'Unmet'} {fmtMoney(Math.abs(breakdown.difference))}
                    </div>}
                  </td>
                  <td className="px-3 py-3">
                    <CompactMoneyList items={breakdown.transferItems} role="transfer" />
                    <div className="mt-1 text-right font-mono font-semibold" data-money={moneyRole(breakdown.transferTotal,'transfer')}>
                      {breakdown.transferTotal > 0 ? fmtMoney(breakdown.transferTotal) : "-"}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Small color chip matching the series color used in the chart + legend.
const NEED_KEY = "What you need (spending + tax)";

function SeriesSwatch({ color }) {
  return (
    <span
      className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm border border-black/10"
      style={{ background: color }}
      aria-hidden="true"
    />
  );
}

// Use the same keys, colors and adjusted values as the plotted series.
function SelectedAccounts({rows, year, onSelect, cashFlow, row, accounts, income, compare, gap}) {
  const index=rows.findIndex(item=>item.year===year);
  const label=cashFlow?'Cash flow chart legend':'Portfolio chart legend';
  function item(key,name,color,role,dash) {
    return <div key={key}>
      <dt>{dash!=null ? <SeriesMark line color={color} dash={dash}/> : <SeriesSwatch color={color}/>}{name}</dt>
      <dd data-money={moneyRole(row[key],role)}>{Number.isFinite(row[key]) ? fmtMoneyFull(row[key]) : '—'}</dd>
    </div>;
  }
  return <aside className="pv-panel selected-accounts" aria-label={label}>
    <strong className="hidden print:block">{yearLabel(year,rows)}</strong>
    <YearControls rows={rows} index={index} onSelect={onSelect}
      heading={!row?'':cashFlow?'Paying for':'Accounts at'}
      label={cashFlow?'Annual cash flow year':'Portfolio over time year'}/>
    <div aria-live="polite" aria-atomic="true">
      <span className="sr-only">{yearLabel(year,rows)}</span>
      {row ? <>
        {cashFlow && <>
          <h3 className="sr-only print:not-sr-only">Income</h3>
          <dl>{income.map(({key,color})=>item(key,key,color,'in'))}</dl>
        </>}
        <h3 className="sr-only print:not-sr-only">{cashFlow?'Withdrawals':'Accounts'}</h3>
        <dl>{accounts.map(({key,name,color})=>item(key,name,color,cashFlow?'transfer':null))}</dl>
        <dl>
          {compare && item('Baseline','Before your changes','var(--chart-comparison)',null,'4 4')}
          {cashFlow ? item(NEED_KEY,NEED_KEY,'var(--chart-need)','out','')
            : item('Annual Spending','Annual Spending','var(--chart-need)','out','6 4')}
          {gap && item(GAP_LABEL,'Not covered: bills the plan cannot pay',GAP_FILL,'gap')}
        </dl>
      </> : <p>This year is before retirement. Choose a retirement year to see your income and withdrawals.</p>}
    </div>
  </aside>;
}

// Chart hover tooltip, shared by the portfolio-composition and cash-flow
// charts. Rendered as a table with a color swatch per row (matching the
// legend), grouped into income vs. account withdrawals on the cash-flow
// chart, with subtotals and the spending+tax "Need" breakdown.
function CashFlowTooltip({ active, payload, isCouple, basis, showNeedBreakdown = false }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  const visiblePayload = payload.filter(
    (item) => item.value != null && item.value !== 0,
  );
  const seriesColor = (item) => item.color || item.fill || "var(--ink-muted)";
  const INCOME_NAMES = new Set(["Salary", "Part-Time", "Social Security", "Pension"]);

  const incomeItems = [];
  const accountItems = [];
  const lineItems = []; // Spending and comparison lines are separate from account balances.
  let needItem = null;
  for (const item of visiblePayload) {
    const name = String(item.name ?? item.dataKey);
    if (name === NEED_KEY) needItem = item;
    else if (name === GAP_LABEL) continue; // shown below the need, not as a withdrawal
    else if (name === "Annual Spending" || item.dataKey === "Baseline") lineItems.push(item);
    else if (INCOME_NAMES.has(name)) incomeItems.push(item);
    else accountItems.push(item);
  }
  const sum = (items) => items.reduce((acc, i) => acc + (i.value || 0), 0);

  const seriesRow = (item) => (
    <tr key={item.dataKey}>
      <td className="py-0.5 pr-4">
        <span className="inline-flex items-center gap-1.5 text-slate-600">
          {item.name==='Annual Spending' || item.dataKey==='Baseline'
            ? <SeriesMark color={seriesColor(item)} line dash={item.strokeDasharray}/>
            : <SeriesSwatch color={seriesColor(item)} />}
          {item.name || item.dataKey}
        </span>
      </td>
      <td className="py-0.5 text-right font-mono tabular-nums text-slate-900">
        {fmtMoneyFull(item.value)}
      </td>
    </tr>
  );
  const groupHeader = (label) => (
    <tr>
      <td
        colSpan={2}
        className="pt-1.5 pb-0.5 text-[12px] font-semibold uppercase tracking-wider text-slate-400"
      >
        {label}
      </td>
    </tr>
  );
  const subtotalRow = (label, value, keySuffix) => (
    <tr key={`subtotal-${keySuffix}`} className="border-t border-slate-200">
      <td className="py-0.5 pr-4 pl-4 text-slate-500">{label}</td>
      <td className="py-0.5 text-right font-mono tabular-nums font-semibold text-slate-900">
        {fmtMoneyFull(value)}
      </td>
    </tr>
  );

  return (
    <div className="chart-tooltip account-tooltip">
      <div className="mb-1.5 font-semibold text-slate-900">
        {formatYearAgeLabel(row, isCouple)}
        <div>{showNeedBreakdown?'Annual cash flow':'Year-end balances'} · {basis}</div>
        {row.homeSale && <div className="flex items-center"><SeriesMark line color={saleColor} dash={saleDash}/><SaleAmount sale={row.homeSale}/></div>}
        <InheritanceAmount deposit={row.inheritanceDeposit}/>
      </div>
      <table className="w-full border-collapse text-xs">
        <tbody>
          {showNeedBreakdown ? (
            <>
              {incomeItems.length > 0 && groupHeader("Income")}
              {incomeItems.map(seriesRow)}
              {incomeItems.length > 1 &&
                subtotalRow("Income total", sum(incomeItems), "income")}
              {accountItems.length > 0 && groupHeader("Withdrawn from accounts")}
              {accountItems.map(seriesRow)}
              {accountItems.length > 1 &&
                subtotalRow("Withdrawals total", sum(accountItems), "accounts")}
            </>
          ) : (
            <>
              {accountItems.map(seriesRow)}
              {accountItems.length > 1 &&
                row.total != null &&
                subtotalRow("Year-end portfolio value", row.total, "portfolio")}
              {[...incomeItems, ...lineItems].map(seriesRow)}
            </>
          )}
        </tbody>
      </table>
      {showNeedBreakdown && row.spending > 0 && (
        <table className="mt-2 w-full border-collapse border-t border-slate-200 pt-2 text-xs">
          <tbody>
            <tr>
              <td className="pt-1.5 pr-4 pb-0.5">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                  <SeriesMark line color={needItem ? seriesColor(needItem) : "var(--chart-need)"}/>
                  {NEED_KEY}
                </span>
              </td>
              <td className="pt-1.5 pb-0.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                {fmtMoneyFull(row.spending + row.tax)}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 pr-4 pl-4 text-slate-500">= Spending</td>
              <td className="py-0.5 text-right font-mono tabular-nums text-slate-900">
                {fmtMoneyFull(row.spending)}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 pr-4 pl-4 text-slate-500">
                + Tax
                {row.earlyPenalty > 0
                  ? ` (incl. ${fmtMoneyFull(row.earlyPenalty)} penalty)`
                  : ""}
              </td>
              <td className="py-0.5 text-right font-mono tabular-nums text-slate-900">
                {fmtMoneyFull(row.tax)}
              </td>
            </tr>
            {row[GAP_LABEL] > 0 && (
              <tr>
                <td className="py-0.5 pr-4 font-semibold text-rose-700">
                  <span className="inline-flex items-center gap-1.5">
                    <SeriesSwatch color={GAP_FILL} />
                    {GAP_LABEL}
                  </span>
                </td>
                <td className="py-0.5 text-right font-mono tabular-nums font-semibold text-rose-700">
                  {fmtMoneyFull(row[GAP_LABEL])}
                </td>
              </tr>
            )}
            {row.conversion > 0 && (
              <tr>
                <td className="py-0.5 pr-4 text-indigo-700">
                  <span className="inline-flex items-center gap-1.5">
                    <SeriesSwatch color="var(--chart-range)" />
                    Roth conversion (taxed, not spending)
                  </span>
                </td>
                <td className="py-0.5 text-right font-mono tabular-nums text-indigo-700">
                  {fmtMoneyFull(row.conversion)}
                </td>
              </tr>
            )}
            {(row.surplusToCash || 0) > 0 && (
              <tr>
                <td className="py-0.5 pr-4 text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <SeriesSwatch color={accountColor('cash')} />
                    Excess over need — saved to Cash
                  </span>
                </td>
                <td className="py-0.5 text-right font-mono tabular-nums text-slate-900">
                  {fmtMoneyFull(row.surplusToCash)}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
      {isCouple && row.ownerDetails && (
        <div className="mt-3 border-t border-slate-200 pt-2">
          <CoupleOwnerDetailGrid ownerDetails={row.ownerDetails} iraConversion={row.iraConversion} />
        </div>
      )}
    </div>
  );
}

// ============================================================
// EARLY-RETIREMENT ACCESS STRATEGY (Rule of 55 / pre-59½ bridge)
// ============================================================
// Personalized guidance for plans that retire before 59½: whether the Rule
// of 55 applies, which accounts carry penalties, and how the projection
// actually funds the bridge years. All numbers come from the same engine
// rows that drive the charts and year-by-year table.

function EarlyAccessStrategyPanel({
  displayInputs,
  results,
  isCouple,
  couple,
  adjust,
  showRealDollars,
  maxSustainableSpending,
  cashStrategyImpact = null,
}) {
  const earliestRetireAge = displayInputs.retirementAge;
  if (earliestRetireAge >= 59.5) return null;

  // Definitive cash-order comparison (same engine, all four orders).
  const activeStrategy = displayInputs.cashStrategy || "cashFirst";
  const strategyCurrent = cashStrategyImpact?.[activeStrategy];
  const strategyBest = cashStrategyImpact
    ? bestCashStrategyAlternative(cashStrategyImpact, activeStrategy)
    : null;
  const strategyBestLabel = strategyBest
    ? CASH_STRATEGY_OPTIONS.find((o) => o.value === strategyBest.value)?.label ||
      strategyBest.value
    : null;
  // Penalties exist but a zero-penalty withdrawal order is available: the
  // user has enough penalty-free money — the order alone causes the cost.
  const orderCausedPenalty =
    strategyBest != null && strategyBest.penaltyTotal <= 0;

  const people = isCouple
    ? [
        {
          label: couple.primary.name || "Primary",
          retirementAge: couple.primary.retirementAge,
          plan: couple.primary.employerPlanLabel || "401k",
        },
        {
          label: couple.spouse.name || "Spouse",
          retirementAge: couple.spouse.retirementAge,
          plan: couple.spouse.employerPlanLabel || "403b",
        },
      ]
    : [
        {
          label: "You",
          retirementAge: displayInputs.retirementAge,
          plan: "401k",
        },
      ];
  const anyRuleOf55 = people.some(
    (p) => p.retirementAge >= 55 && p.retirementAge < 59.5,
  );
  const anyIneligible = people.some((p) => p.retirementAge < 55);

  // Bridge rows: retirement years in which a retired person is still under 60
  // (the annual model's stand-in for 59½). These are the years early-access
  // rules bite — the same rows shown in the charts and table.
  const bridgeRows = results.yearlyData.filter((d) => {
    if (d.phase === "accumulation") return false;
    if (!isCouple) return d.age < 60;
    const primaryBridging =
      d.primaryAge >= couple.primary.retirementAge && d.primaryAge < 60;
    const spouseBridging =
      d.spouseAge >= couple.spouse.retirementAge && d.spouseAge < 60;
    return primaryBridging || spouseBridging;
  });
  const sumAdj = (fn) =>
    bridgeRows.reduce((acc, d) => acc + adjust(fn(d) || 0, d.year), 0);
  const bridgeNeed = sumAdj((d) => d.spending + d.tax);
  const bridgeIncome = sumAdj((d) => d.partTime + (d.pension || 0) + d.ss);
  const fromCash = sumAdj((d) => d.fromCash);
  const fromTaxable = sumAdj((d) => d.fromTaxable);
  const fromHsa = sumAdj((d) => d.hsaWithdrawal);
  // Inherited (BCO) draws are penalty-free at any age (death exception), so
  // they count with the bridge-friendly sources, never the penalized ones.
  const fromInherited = sumAdj((d) => d.fromInherited || 0);
  const fromPreTax = sumAdj((d) => d.from401k + d.fromIra);
  const fromRoth = sumAdj((d) => d.fromRoth);
  const totalPenalties = results.yearlyData.reduce(
    (acc, d) => acc + adjust(d.earlyPenalty || 0, d.year),
    0,
  );
  const penaltyDraws = fromPreTax + fromRoth;
  const bridgeCovered = penaltyDraws < Math.max(1000, bridgeNeed * 0.01);
  const dollarNote = showRealDollars
    ? "today's dollars"
    : "future (inflated) dollars";
  const bridgeYearCount = bridgeRows.length;
  const stillWorking = displayInputs.currentAge < earliestRetireAge;

  const accessRows = [
    {
      name: accountLabel('cash'),
      balance: displayInputs.balanceCash,
      status: "No penalty at any age. Interest is taxed as ordinary income.",
      tone: "good",
    },
    {
      name: accountLabel('taxable'),
      balance: displayInputs.balanceTaxable,
      status:
        "No penalty at any age. Only the gain portion of each sale is taxed — often at 0% capital-gains rates when your other income is low.",
      tone: "good",
    },
    {
      name: "HSA",
      balance: displayInputs.balanceHsa,
      status:
        "Tax- and penalty-free at any age for qualified medical costs (including many insurance premiums and out-of-pocket bills).",
      tone: "good",
    },
    {
      name: "Inherited (BCO)",
      balance: displayInputs.balanceInherited,
      status:
        "No 10% penalty at ANY age — beneficiary distributions use the IRS death exception. The taxable portion is ordinary income, and required payouts continue on the beneficiary schedule. (Spousal continuation — retitling as your own — would give up this exemption before 59½.)",
      tone: "good",
    },
    {
      name: isCouple ? "Workplace plans (401(k)/403(b))" : "401(k) / 403(b)",
      balance: displayInputs.balance401k,
      status: anyRuleOf55
        ? "Penalty-free before 59½ ONLY under the Rule of 55: just the plan at the employer you leave at 55+, and only if that plan allows post-separation withdrawals. Old employers' plans stay penalized. Otherwise: 10% penalty + income tax."
        : "10% penalty + ordinary income tax on withdrawals before 59½. The Rule of 55 does not apply to this plan (see below).",
      tone: anyRuleOf55 ? "warn" : "bad",
    },
    {
      name: "Traditional IRA",
      balance: displayInputs.balanceTradIra,
      status:
        "10% penalty + ordinary income tax before 59½. The Rule of 55 NEVER applies to IRAs — rolling a 401(k) into an IRA before 55 permanently gives up that exception for the rolled money.",
      tone: "bad",
    },
    {
      name: "Roth IRA",
      balance: displayInputs.balanceRoth,
      status:
        "In real life, direct contributions can come out any time tax- and penalty-free; earnings and conversions less than 5 years old are penalized before 59½. This model is conservative: it penalizes ALL early Roth withdrawals and draws Roth last.",
      tone: "warn",
    },
  ].filter((row) => (row.balance || 0) > 0);

  const toneStyles = {
    good: "text-emerald-700",
    warn: "text-amber-700",
    bad: "text-rose-700",
  };

  return (
    <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm print:shadow-none print:border-slate-300 print-avoid-break">
      <div className="flex flex-wrap items-center gap-2 mb-1">
        <h2 className="text-lg font-bold text-slate-900">
          Accessing Money Before 59½ — Your Strategy
        </h2>
        <span
          className={`text-xs font-semibold px-2 py-0.5 rounded border ${
            anyRuleOf55
              ? "bg-amber-50 text-amber-800 border-amber-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          <TermLabel info={TERM_HELP.ruleOf55}>
            {anyRuleOf55
              ? anyIneligible
                ? "Rule of 55: partial"
                : "Rule of 55: applies, with limits"
              : "Rule of 55: not available"}
          </TermLabel>
        </span>
      </div>
      <p className="text-xs text-slate-500 mb-4">
        You plan to retire at {earliestRetireAge}, before retirement accounts
        unlock at 59½. Here is what that means and how this plan handles it.
        All figures below come from the same projection as the charts and
        table, in {dollarNote}.
      </p>

      {/* Plain-language verdict, mirroring the engine's actual strategy */}
      <div
        className={`mb-4 rounded border p-3 text-xs leading-relaxed ${
          bridgeCovered
            ? "bg-emerald-50 border-emerald-200 text-emerald-900"
            : "bg-amber-50 border-amber-300 text-amber-900"
        }`}
      >
        {anyRuleOf55 && !anyIneligible ? (
          <span>
            <span className="font-semibold">
              The Rule of 55 can help you, but it is narrower than most people
              think.
            </span>{" "}
            It covers only the 401(k)/403(b) at the employer you leave at 55 or
            later — never IRAs, never old employers' plans — and only if the
            plan allows partial withdrawals after you leave.{" "}
          </span>
        ) : (
          <span>
            <span className="font-semibold">
              The Rule of 55 does not apply to your situation
              {isCouple && anyRuleOf55 ? " for every account" : ""}.
            </span>{" "}
          </span>
        )}
        Could cash and taxable investments pay for the first few years of
        retirement? That could give you time to wait before drawing on accounts
        with early withdrawal penalties.{" "}
        {bridgeCovered ? (
          <span>
            <span className="font-semibold">
              You’d draw little or nothing from your own retirement accounts.
            </span>{" "}
            The plan shows {fmtMoney(penaltyDraws)} in those withdrawals over {bridgeYearCount} early retirement year{bridgeYearCount===1?'':'s'}.
            Check Year by year to see whether your income and available funds cover your expenses.
          </span>
        ) : orderCausedPenalty ? (
          <span>
            <span className="font-semibold">
              Changing the order you withdraw from your accounts could help you avoid an early withdrawal penalty.
            </span>{" "}
            The "{CASH_STRATEGY_OPTIONS.find((o) => o.value === activeStrategy)
              ?.label || activeStrategy}" setting uses {fmtMoney(penaltyDraws)} from retirement accounts in those years.
            The plan estimates {fmtMoney(totalPenalties)} in early withdrawal penalties. The test with “{strategyBestLabel}” shows none.
            You can check that option in {PAGE_TITLES.accounts} → {accountSections.reserve.title}.
          </span>
        ) : (
          <span>
            <span className="font-semibold">
              Here’s how much you’d use from retirement accounts.
            </span>{" "}
            Your plan shows {fmtMoney(penaltyDraws)} in withdrawals in those early years and {fmtMoney(totalPenalties)} in early withdrawal penalties over the whole plan.
            Check the yearly figures and compare the options below.
          </span>
        )}
      </div>

      {/* Per-person eligibility */}
      <div className="mb-4">
        <p className="text-xs font-semibold text-slate-700 mb-2">
          Why {anyRuleOf55 ? "— and where —" : ""} the Rule of 55{" "}
          {anyRuleOf55 ? "applies" : "is not available"}:
        </p>
        <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed list-disc list-inside">
          {people.map((p) => {
            if (p.retirementAge >= 59.5) {
              return (
                <li key={p.label}>
                  <span className="font-medium">{p.label}</span> retires at{" "}
                  {p.retirementAge}, after 59½ — no early-withdrawal problem
                  for {isCouple ? `${p.label}'s` : "your"} accounts.
                </li>
              );
            }
            if (p.retirementAge >= 55) {
              return (
                <li key={p.label}>
                  <span className="font-medium">{p.label}</span> retires at{" "}
                  {p.retirementAge}, in or after the year of turning 55 — so
                  the Rule of 55 can make{" "}
                  {isCouple ? `${p.label}'s ${p.plan}` : `your ${p.plan}`}{" "}
                  penalty-free, but only the current employer's plan and only
                  if it allows post-separation withdrawals. IRAs still wait
                  until 59½. This model optimistically assumes the whole{" "}
                  {p.plan} qualifies.
                </li>
              );
            }
            return (
              <li key={p.label}>
                <span className="font-medium">{p.label}</span> retires at{" "}
                {p.retirementAge} — {55 - p.retirementAge} year
                {55 - p.retirementAge === 1 ? "" : "s"} before the Rule of 55
                window opens. The rule requires leaving your employer{" "}
                <em>in or after the calendar year you turn 55</em>, so it will
                not apply to any of{" "}
                {isCouple ? `${p.label}'s` : "your"} retirement accounts for
                this retirement. Every 401(k)/traditional IRA dollar withdrawn before 59½
                carries a 10% penalty on top of income tax, and this
                projection includes those penalties. (Returning to work later
                and separating again at 55+ could re-open the rule for that
                new employer's plan only.)
              </li>
            );
          })}
        </ul>
      </div>

      {/* Account access table */}
      <div className="mb-4">
        <p className="text-xs font-semibold text-slate-700 mb-2">
          What you can touch before 59½ — your accounts:
        </p>
        <div className="overflow-x-auto rounded border border-slate-200">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 text-left font-semibold text-slate-700">
                  Account
                </th>
                <th className="px-3 py-2 text-right font-semibold text-slate-700">
                  Balance today
                </th>
                <th className="px-3 py-2 text-left font-semibold text-slate-700">
                  Access before 59½
                </th>
              </tr>
            </thead>
            <tbody>
              {accessRows.map((row) => (
                <tr key={row.name} className="border-b border-slate-100 align-top">
                  <td className="px-3 py-2 font-medium text-slate-800 whitespace-nowrap">
                    {row.name}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {fmtMoney(row.balance)}
                  </td>
                  <td className={`px-3 py-2 leading-relaxed ${toneStyles[row.tone]}`}>
                    {row.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bridge-years funding, from the actual projection */}
      {bridgeYearCount > 0 && (
        <div className="mb-4">
          <p className="text-xs font-semibold text-slate-700 mb-2">
            Your bridge years by the numbers ({bridgeYearCount} year
            {bridgeYearCount === 1 ? "" : "s"} before 59½, in {dollarNote}):
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            <div className="rounded border border-slate-200 bg-slate-50 p-2">
              <div className="text-slate-500">Spending + taxes to cover</div>
              <div className="font-bold text-slate-900 text-sm">
                <span data-money={moneyRole(bridgeNeed,'out')}>{fmtMoney(bridgeNeed)}</span>
              </div>
            </div>
            <div className="rounded border border-slate-200 bg-slate-50 p-2">
              <div className="text-slate-500">
                Covered by income (part-time / pension)
              </div>
              <div className="font-bold text-emerald-700 text-sm">
                <span data-money={moneyRole(bridgeIncome,'in')}>{fmtMoney(bridgeIncome)}</span>
              </div>
            </div>
            <div className="rounded border border-slate-200 bg-slate-50 p-2">
              <div className="text-slate-500">
                From penalty-free funds (cash, taxable, HSA
                {fromInherited > 0 ? ", inherited BCO" : ""})
              </div>
              <div className="font-bold text-sky-700 text-sm">
                <span data-money={moneyRole(fromCash + fromTaxable + fromHsa + fromInherited,'transfer')}>{fmtMoney(fromCash + fromTaxable + fromHsa + fromInherited)}</span>
              </div>
            </div>
            <div className="rounded border border-slate-200 bg-slate-50 p-2">
              <div className="text-slate-500">
                From retirement accounts (penalized)
              </div>
              <div
                className={`font-bold text-sm ${
                  penaltyDraws > 0 ? "text-rose-700" : "text-slate-900"
                }`}
              >
                <span data-money={moneyRole(penaltyDraws,'transfer')}>{fmtMoney(penaltyDraws)}</span>
                {totalPenalties > 0 && (
                  <span className="block text-[12px] font-medium text-rose-600">
                    incl. <span data-money={moneyRole(totalPenalties,'out')}>{fmtMoney(totalPenalties)}</span> of 10% penalties
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Funding sources depend on the selected withdrawal order. */}
      <div className="mb-4">
        <p className="text-xs font-semibold text-slate-700 mb-2">
          Which accounts could pay the bills before age 59½?
        </p>
        <ul className="list-disc list-inside space-y-1.5 text-xs text-slate-700 leading-relaxed">
          <li><strong>Pay and pensions.</strong> Check how much income you’ll have after you leave work and when those payments begin.</li>
          <li><strong>Cash and savings accounts.</strong> How much cash would you still want on hand for an emergency?</li>
          <li><strong>Brokerage accounts.</strong> Check the gains the plan expects when you sell investments and how they affect taxes.</li>
          <li><strong>Health savings accounts.</strong> Check which medical bills you could pay with your HSA.</li>
          {(displayInputs.balanceInherited || 0) > 0 && (
            <li><strong>Inherited accounts.</strong> Check the withdrawal schedule, the income it adds and how it affects your health insurance costs.</li>
          )}
          <li><strong>Retirement accounts.</strong> {anyRuleOf55
            ? 'Check which workplace accounts qualify for the Rule of 55 and whether the plan allows partial withdrawals.'
            : 'Check for early withdrawal penalties before relying on this money.'} See Year by year to check when the plan uses Roth funds.</li>
        </ul>
      </div>

      {/* Tax and long-term implications */}
      <div className="mb-4">
        <p className="text-xs font-semibold text-slate-700 mb-2">
          How could this affect you later?
        </p>
        <ul className="list-disc list-inside space-y-1.5 text-xs text-slate-700 leading-relaxed">
          <li>Check the taxes shown in the years you sell investments. The amount depends on gains and other income.</li>
          <li>Early withdrawal penalties are separate from income taxes. Your plan estimates {fmtMoney(totalPenalties)} in penalties.</li>
          <li>If you spend cash first, more money could stay in accounts with required withdrawals starting at age {results.summary.rmdStartAge}. Try Roth conversions to compare the tax bill now and later.</li>
          <li>If you buy Marketplace insurance, check whether withdrawals or Roth conversions change the help you could get with premiums.</li>
          <li>How long would your remaining cash last if investments dropped in value? Try “Simulate different markets”</li>
        </ul>
      </div>

      {/* Alternatives */}
      <div className="mb-2">
        <p className="text-xs font-semibold text-slate-700 mb-2">
          What else could you try?
        </p>
        <ul className="list-disc list-inside space-y-1.5 text-xs text-slate-700 leading-relaxed">
          {strategyBest && strategyCurrent && strategyCurrent.penaltyTotal > 0 && (
            <li>
              <span className="font-medium">
                Change the withdrawal order.
              </span>{" "}
              In {PAGE_TITLES.accounts} → {editAccountsTitle} → {accountSections.reserve.title}, choosing "
              {strategyBestLabel}"{" "}
              {strategyBest.penaltyTotal <= 0
                ? "eliminates the projected early-withdrawal penalties entirely."
                : `cuts the projected early-withdrawal penalties by about ${Math.round(
                    (1 - strategyBest.penaltyTotal / strategyCurrent.penaltyTotal) * 100,
                  )}%.`}
            </li>
          )}
          {anyIneligible && (
            <li>
              <span className="font-medium">
                Try working until the year you turn 55.
              </span>{" "}
              Compare retiring at 55 with retiring at {earliestRetireAge}. Ask your employer whether the Rule of 55 could apply.
              {totalPenalties > 0 && ` Your current plan shows ${fmtMoney(totalPenalties)} in early withdrawal penalties.`}
            </li>
          )}
          <li>
            <span className="font-medium">
              <TermLabel info={TERM_HELP.sepp}>
                SEPP / 72(t) payments
              </TermLabel>
            </span>{" "}
            follow a strict schedule. Before starting, ask a professional how long you’d need to keep it up and what changing the payments could cost.
          </li>
          <li>
            <span className="font-medium">Roth IRA contributions.</span> Check your records for how much you contributed directly, how much you converted and what you earned. Ask which amounts you can use without a penalty.
          </li>
          <li>
            <span className="font-medium">Part-time income.</span>{" "}
            {displayInputs.partTimeIncome > 0
              ? `Your plan includes ${fmtMoney(displayInputs.partTimeIncome)} a year. Try changing how long you work to see how much you’d need from your accounts.`
              : "Try adding part-time pay under Income. See how much less you’d need to take from your accounts."}
          </li>
          {stillWorking && (
            <li>
              <span className="font-medium">
                Compare where to save before retirement.
              </span>{" "}
              Check how a change to your workplace contributions would affect your employer match and how much money you could access right away.
            </li>
          )}
          {maxSustainableSpending != null &&
            maxSustainableSpending < displayInputs.baseExpenses && (
              <li>
                <span className="font-medium">Try a different budget.</span>{" "}
                Compare the planner’s estimate of {fmtMoney(maxSustainableSpending)} a year with the {fmtMoney(displayInputs.baseExpenses)} you’ve allowed for everyday spending.
              </li>
            )}
        </ul>
      </div>

      <p className="text-[12px] text-slate-400 italic">
        Estimates only — early-withdrawal rules have exceptions and traps this
        tool can't see (plan documents, state rules, disability/medical
        exceptions, 457(b) plans with no early penalty). Confirm your specific
        situation with a fee-only fiduciary or CPA before acting.
      </p>
    </div>
  );
}

// ============================================================
// MAIN COMPONENT
// ============================================================

// ============================================================
// SCENARIO COMPARISON
// ============================================================

function compareScenarios(baseInputs, retirementAges, spendingLevels) {
  const scenarios = [];
  const coupleInputs = isCoupleMode(baseInputs)
    ? normalizeCoupleInputs(baseInputs.couple)
    : null;
  const shared = coupleInputs?.shared ?? baseInputs;
  for (const age of retirementAges) {
    for (const spending of spendingLevels) {
      const inputs = coupleInputs
        ? normalizeInputs({
            ...baseInputs,
            couple: {
              ...coupleInputs,
              primary: {
                ...coupleInputs.primary,
                retirementAge: age,
              },
              shared: {
                ...coupleInputs.shared,
                ...scaledBudget(coupleInputs.shared, spending),
              },
            },
          })
        : {
            ...baseInputs,
            retirementAge: age,
            baseExpenses: spending,
          };
      const result = simulatePlan(inputs);
      const endYear = result.yearlyData.at(-1)?.year;
      scenarios.push({
        inputs,
        retirementAge: age,
        spouseRetirementAge: coupleInputs?.spouse.retirementAge,
        baseExpenses: spending,
        portfolioAtRetirement: result.summary.portfolioAtRetirement,
        portfolioAtEnd: result.summary.portfolioAtEnd,
        endYear,
        endAge: result.yearlyData.at(-1)?.age,
        realEnd: result.summary.portfolioAtEnd / Math.pow(1 + shared.inflation, endYear + 1 - (shared.projectionStartYear ?? PROJECTION_START_YEAR)),
        shortAge: computeShortfallInfo(result).firstShortfallAge,
        valid: result.summary.calculationValid,
        failed: result.summary.depleted,
        yearsOfRetirement: result.yearlyData.filter(row=>row.phase!=='accumulation').length,
        lifetimeSpending: result.yearlyData.reduce((sum,row)=>sum+(row.spending||0),0),
      });
    }
  }
  return scenarios;
}

// ============================================================
// MONTE CARLO — Sequence of Returns Risk
// ============================================================

















// ============================================================
// SETTINGS IMPORT — parse the pasted "Label: value" text
// ============================================================
// Reverses SettingsExport's plain-text format: `## Section` headers plus
// `Label: Value` rows. Labels are matched case-insensitively against the same
// labels the export writes (plus a few sidebar aliases). A handful of labels
// are ambiguous on their own ("Balance", "Cost Basis") and are only matched
// inside the "Inherited (BCO)" section, so section context is tracked.



// value parsers shared by the field specs





// Each spec: internal field, value kind, accepted labels (normalized at match
// time), optional `requireSection` substring, optional `parseEnum`.






// Parse pasted settings text into an `updates` object plus applied/skipped
// summaries. Couple-mode text (Household / Primary / Spouse sections) is
// detected but not applied — flat individual fields would map incorrectly.


// Box-Muller transform for normal distribution






// ============================================================
// DIAGNOSE WHY SUCCESS RATE IS WHAT IT IS
// ============================================================



// Bisection on base lifestyle spending: the largest value (to the nearest
// $500) where the plan does not run out of money, holding every other input
// constant. Costs roughly 15-30 simulatePlan runs; callers must memoize.


// ============================================================
// CASH-STRATEGY PENALTY IMPACT — definitive, not hypothetical
// ============================================================
// The engine knows exactly whether a withdrawal order sends money through
// penalized accounts before 59½. Run the full projection once per strategy
// (everything else held constant) so the UI can state what WILL happen with
// the user's actual inputs and recommend the order that minimizes penalties.







// Given the impact map and the active strategy, pick the alternative order
// that cuts penalties the most without creating a new funding shortfall.
// Returns null when no alternative meaningfully beats the current one.


// Horizon-aware safe-withdrawal guideline. The classic 4% rule is calibrated
// to ~30-year retirements; longer horizons warrant a lower starting rate.


// Materiality bars for unmet cash flow, shared by EVERY surface that flags
// shortfalls (plan banner, depleted flag, Monte Carlo failure counting, the
// year-table SHORTFALL badge) so they can never disagree. The iterative
// tax/IRMAA solvers can leave a few dollars of rounding residue even in
// fully funded years (also smoothed by the engines' residue top-up); only
// treat unmet need as real once it clears these bars.





// Scan the projection for the first year the plan cannot fund itself and
// classify overall plan health for the always-visible status banner.
// Returns { status: "danger" | "warning" | "ok", ... }.




function scaleOwnerDetails(ownerDetails, factor) {
  if (!ownerDetails) return ownerDetails;
  const moneyFields = [
    "from401k",
    "fromIra",
    "fromRoth",
    "fromRoth401k",
    "hsaWithdrawal",
    "taxableHsaWithdrawal",
    "conversion",
    "rmdAmount",
    "ss",
    "pension",
    "partTime",
    "wages",
    "fica",
    "contribution401kApplied",
    "contributionHsaApplied",
  ];
  const scalePerson = (person = {}) => {
    const scaled = { ...person };
    for (const field of moneyFields) {
      if (typeof scaled[field] === "number") scaled[field] *= factor;
    }
    return scaled;
  };
  return {
    primary: scalePerson(ownerDetails.primary),
    spouse: scalePerson(ownerDetails.spouse),
  };
}

function CouplePersonInputs({ title, person, onChange, shared, onSetting, onRoth }) {
  const contributionLimits = getContributionLimits(
    person.currentAge,
    shared.projectionStartYear ?? PROJECTION_START_YEAR,
    shared.inflation,
    person.hsaCoverage === 'family' ? 2 : 1,
  );
  const employerPlanLabel = person.employerPlanLabel || "401k";
  const who = person.name || title;
  const variant = title === "Spouse" ? "spouse" : "primary";
  return (
    <>
      <SettingsPage id="taxes"><FinancialDetails values={person} onChange={onChange} personOnly scope={title} onSetting={onSetting} /></SettingsPage>
      <SettingsPage id="basics"><Section owner={variant} title={`${who}: ages`} {...agesSummary(person)}>
      <TextInput label="Name" value={person.name} onChange={onChange("name")} />
      <NumberInput
        label={fieldLabel('currentAge')}
        value={person.currentAge}
        onChange={onChange("currentAge")}
      />
      <NumberInput
        label={fieldLabel('retirementAge')}
        value={person.retirementAge}
        onChange={onChange("retirementAge")}
      />
      <NumberInput
        label={fieldLabel('planThroughAge')}
        value={person.planThroughAge}
        onChange={onChange("planThroughAge")}
      />
      </Section></SettingsPage>
      <SettingsPage id="savings"><Section owner={variant} title={`${who}: ${accountSections.person.title}`}
        description={accountSections.person.description} {...balancesSummary(person, variant)}>
      <BalanceInstructions/>
      <TextInput
        label="Name of the work retirement account"
        value={employerPlanLabel}
        onChange={onChange("employerPlanLabel")}
        hint="For example 401(k), 403(b) or TSP. This name appears in your results."
      />
      <BalanceInput owner={variant} field="balance401k"
        label={`${employerPlanLabel} pre-tax balance`}
        value={person.balance401k}
        onChange={onChange("balance401k")}
        prefix="$"
        step={1000}
      />
      <BalanceInput owner={variant} field="balanceRoth401k" label="Roth workplace balance" hint="Enter only the Roth portion. Enter the pre-tax portion in the pre-tax field." prefix="$" step={1000}
        value={person.balanceRoth401k || 0} onChange={onChange("balanceRoth401k")}/>
      <BalanceInput owner={variant} field="balanceTradIra"
        label="Traditional IRA"
        value={person.balanceTradIra}
        onChange={onChange("balanceTradIra")}
        prefix="$"
        step={1000}
      />
      <BalanceInput owner={variant} field="balanceRoth"
        label="Roth IRA"
        value={person.balanceRoth}
        onChange={onChange("balanceRoth")}
        prefix="$"
        step={1000}
      />
      <NumberInput
        label="Total you have put into your Roth IRA"
        value={person.rothBasis || 0}
        onChange={onChange("rothBasis")}
        prefix="$"
        step={1000}
        hint="This is part of the Roth IRA balance above. Include only this person’s contributions. Leave it blank if you’re unsure."
      />
      <BalanceInput owner={variant} field="balanceHsa"
        label={fieldLabel('balanceHsa')}
        value={person.balanceHsa}
        onChange={onChange("balanceHsa")}
        prefix="$"
        step={1000}
        info={TERM_HELP.hsa}
      />
      <NumberInput
        label={`${employerPlanLabel} contributions per year`}
        value={person.contrib401k}
        onChange={onChange("contrib401k")}
        prefix="$"
        step={500}
        hint={`The most this person can put in for ${yearInText(shared.projectionStartYear ?? PROJECTION_START_YEAR,person)} is ${fmtMoneyFull(contributionLimits.k401Employee)}.`}
      />
      <NumberInput
        label={fieldLabel('contribMatch')}
        value={person.contribMatch}
        onChange={onChange("contribMatch")}
        prefix="$"
        step={500}
      />
      <NumberInput
        label={fieldLabel('contribHsa')}
        value={person.contribHsa}
        note={!['family','self'].includes(person.hsaCoverage)}
        hint={['family','self'].includes(person.hsaCoverage) ? `The most for a full year is ${fmtMoneyFull(contributionLimits.hsa)}. Couples may have to share one limit.` : 'Not counted yet. Choose the HSA coverage under “Tax and account details”.'}
        onChange={onChange("contribHsa")}
        prefix="$"
        step={500}
      />
      </Section></SettingsPage>
      <SettingsPage id="income"><Section owner={variant} title={`${who}: income`} section="income" {...incomeSummary(person, true)}>
      <WorkTiming person={person} change={onChange} />
      <div data-review-owner={title.toLowerCase()}><div data-review-field="salaryIncome">
      <NumberInput
        label="Yearly salary before tax"
        nullable
        value={person.salaryConfirmed || person.salaryIncome > 0 ? person.salaryIncome : null}
        onChange={onChange("salaryIncome")}
        prefix="$"
        step={1000}
        hint="Not sure? Leave it blank. Enter 0 if there is no salary. Workplace contributions can’t be more than the salary."
      />
      </div></div>
      <NumberInput
        label="Part-time pay per year after you retire"
        value={person.partTimeIncome}
        onChange={onChange("partTimeIncome")}
        prefix="$"
        step={1000}
      />
      <NumberInput
        label="Years of part-time work"
        hint="Counted from the month this person retires."
        value={person.partTimeYears}
        onChange={onChange("partTimeYears")}
      />
      <NumberInput
        label="Yearly Social Security at full retirement age"
        value={person.ssIncome}
        onChange={onChange("ssIncome")}
        prefix="$"
        step={1000}
        info={TERM_HELP.fra}
      />
      <SocialSecurityTiming person={person} start={shared.projectionStartYear} onChange={onChange("ssAge")} />
      <NumberInput
        label="Pension per year"
        value={person.pensionIncome}
        onChange={onChange("pensionIncome")}
        prefix="$"
        step={1000}
      />
      <NumberInput
        label="Age your pension starts"
        value={person.pensionStartAge}
        onChange={onChange("pensionStartAge")}
      />
      <PctInput
        label="Yearly pension increase"
        value={person.pensionCola}
        onChange={onChange("pensionCola")}
      />
      <div className="mb-3 mt-2 p-2 bg-slate-50 rounded border border-slate-200">
        <label className="flex items-start gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={person.pensionNyExempt !== false}
            onChange={(e) => onChange("pensionNyExempt")(e.target.checked)}
            className="mt-0.5"
          />
          <div>
            <div className="text-xs font-medium text-slate-700">
              New York does not tax this pension
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Tick this for most government pensions. Untick it for a private pension.
            </div>
          </div>
        </label>
      </div>
      </Section></SettingsPage>
      <SettingsPage id="taxes"><Section owner={variant} section="required" title={`${who}: required withdrawals and Roth conversions`}
        {...personTaxSummary(person, shared)}>
      <NumberInput
        label="Age required withdrawals start (RMD)" searchKey="rmdStartAge"
        value={person.rmdStartAge}
        onChange={onChange("rmdStartAge")}
        hint={person.rmdOverride ? `You changed this. The age set by law is ${defaultRmdStartAge(person.currentAge,shared.projectionStartYear ?? PROJECTION_START_YEAR)}.` : 'Set by law, based on birth year.'}
      />
      {person.rmdOverride && <button type="button" onClick={() => onChange('rmdStartAge')(null)}>Use the age set by law</button>}
      <RothOptimizer inputs={person} owner={variant} onRoth={onRoth} apply={onChange("rothSchedule")} start={shared.projectionStartYear}>
      <NumberInput
        label="Move to Roth each year from retirement through age 59"
        value={person.conversionBridge}
        onChange={onChange("conversionBridge")}
        prefix="$"
        step={5000}
        hint="Starts when this person retires."
      />
      <NumberInput
        label="Move to Roth each year from age 60 to 64"
        value={person.conversionMid}
        onChange={onChange("conversionMid")}
        prefix="$"
        step={5000}
      />
      <NumberInput
        label="Move to Roth each year from 65 until Social Security starts"
        value={person.conversionFinal}
        onChange={onChange("conversionFinal")}
        prefix="$"
        step={5000}
      />
      </RothOptimizer>
      </Section></SettingsPage>
    </>
  );
}

// One always-visible slider+number pair. Slider for exploration (continuous
// live feedback), number input for exact entry — both bound to the same state.
function LeverRow({ label, value, onChange, min, max, step, isPercent = false, prefix, wholeRange }) {
  const id = useId();
  const display = isPercent ? Math.round(value * 10000) / 100 : value;
  const emit = (n) => {
    if (Number.isNaN(n)) return;
    onChange(isPercent ? n / 100 : n);
  };
  const clamped = Math.min(max, Math.max(min, display));
  return (
    <div className="mb-2.5 last:mb-0">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-slate-600">{label}</label>
        <div className="relative">
          {prefix && (
            <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-slate-400 text-[12px] pointer-events-none">
              {prefix}
            </span>
          )}
          <NumericField
            id={id}
            value={display}
            wholeRange={wholeRange}
            step={step}
            onValue={emit}
            className={`w-24 text-right rounded border border-slate-300 bg-white text-slate-900 text-xs py-0.5 pr-1.5 ${prefix ? "has-prefix" : "pl-1.5"} focus:ring-1`}
          />
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={clamped}
        onChange={(e) => emit(Number(e.target.value))}
        className="w-full accent-indigo-600 mt-1 cursor-pointer"
        aria-label={label}
      />
    </div>
  );
}

// The handful of inputs that drive most outcomes, pinned at the top of the
// sidebar so users can drag them and watch the results bar react. Every
// lever also exists in the detailed sections below — same state, two views.


function KeyLevers({ inputs, isCouple, update, updateCouple }) {
    const couple = isCouple ? normalizeCoupleInputs(inputs.couple) : null;
  return (
    <div className="quick-controls">
      <div>
      {isCouple ? (
        <>
          <LeverRow
            label="Primary retires at"
            value={couple.primary.retirementAge}
            onChange={updateCouple("primary", "retirementAge")}
            min={50}
            max={75}
            step={1}
          />
          <LeverRow
            label="Spouse retires at"
            value={couple.spouse.retirementAge}
            onChange={updateCouple("spouse", "retirementAge")}
            min={50}
            max={75}
            step={1}
          />
          <LeverRow
            label={fieldLabel('postReturn')+' (%)'}
            value={couple.shared.postReturn}
            onChange={updateCouple("shared", "postReturn")}
            min={2}
            max={10}
            step={0.1}
            isPercent
          />
        </>
      ) : (
        <>
          <LeverRow
            label={fieldLabel('retirementAge')}
            value={inputs.retirementAge}
            onChange={update("retirementAge")}
            min={50}
            max={75}
            step={1}
          />
          <LeverRow
            label={fieldLabel('ssAge')}
            wholeRange={claimAgeRange}
            value={inputs.ssAge}
            onChange={update("ssAge")}
            min={62}
            max={70}
            step={1}
          />
          <LeverRow
            label={fieldLabel('preReturn')+' (%)'}
            value={inputs.preReturn}
            onChange={update("preReturn")}
            min={2}
            max={10}
            step={0.1}
            isPercent
          />
          <LeverRow
            label={fieldLabel('postReturn')+' (%)'}
            value={inputs.postReturn}
            onChange={update("postReturn")}
            min={2}
            max={10}
            step={0.1}
            isPercent
          />
        </>
      )}
      <p className="muted">Spending is at today’s prices and leaves out healthcare.</p>
      </div>
    </div>
  );
}




// Cash drawdown controls — used by the individual sidebar and, in couple
// mode, the shared Household section (cash is a shared bucket).
// `penaltyImpact` is the per-strategy projection comparison computed in the
// main component, so the guidance below states what the user's actual plan
// DOES — never a hypothetical "can".
function CashStrategyInputs({
  values,
  onChange,
  earlyRetirement = false,
  penaltyImpact = null,
}) {
  const strategyId = useId();
  const strategy = values.cashStrategy || "cashFirst";
  const selected = CASH_STRATEGY_OPTIONS.find((o) => o.value === strategy);
  const reserveActive = !!selected && strategy !== "cashFirst";
  const current = penaltyImpact?.[strategy];
  const best = penaltyImpact
    ? bestCashStrategyAlternative(penaltyImpact, strategy)
    : null;
  const bestLabel = best
    ? CASH_STRATEGY_OPTIONS.find((o) => o.value === best.value)?.label
    : null;
  return (
    <>
      <div className="mb-3">
        <label htmlFor={strategyId} className="block text-xs font-medium text-slate-600 mb-1">
          {fieldLabel('cashStrategy')}</label>
        <select
          id={strategyId}
          value={strategy}
          onChange={(e) => onChange("cashStrategy")(e.target.value)}
          className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-sm py-1.5 px-2 focus:border-indigo-500 transition"
        >
          {CASH_STRATEGY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {selected && (
          <p className="text-xs text-slate-500 mt-1">{selected.blurb}</p>
        )}
        {earlyRetirement && current && current.penaltyTotal <= 0 && (
          <p className="text-xs text-emerald-800 mt-1 bg-emerald-50 border border-emerald-200 rounded px-2 py-1">
            ✓ With this choice, you pay{" "} <span className="font-semibold"> no 10% early-withdrawal penalties </span>{" "} before 59½.
          </p>
        )}
        {earlyRetirement && current && current.penaltyTotal > 0 && (
          <div className="text-xs text-amber-900 mt-1 bg-amber-50 border border-amber-300 rounded px-2 py-1.5 space-y-1">
            <p>
              <span className="font-semibold">
                With this choice, you take{" "} {fmtMoney(current.penalizedDraws)} from retirement accounts before 59½ </span>{" "} and pay {fmtMoney(current.penaltyTotal)} in 10% penalties
              across {current.penaltyYears} year
              {current.penaltyYears === 1 ? "" : "s"} (ages{" "}
              {current.firstPenaltyAge}
              {current.lastPenaltyAge !== current.firstPenaltyAge
                ? `–${current.lastPenaltyAge}`
                : ""}
              , the PENALTY rows in the table).
            </p>
            {best && best.penaltyTotal <= 0 && (
              <p>
                <span className="font-semibold">
                  You are not short of money.
                </span>{" "}
                Your cash, brokerage money and income are enough to reach 59½ without touching retirement accounts. You pay this penalty only because of the choice
                {strategy !== "cashFirst" &&
                (values.cashReserveFloor || 0) > 0
                  ? " and the cash reserve"
                  : ""}{" "}
                you made here.
              </p>
            )}
            {best ? (
              <p>
                <span className="font-semibold">
                  {best.penaltyTotal <= 0
                    ? `To avoid the penalty, switch to “${bestLabel}”`
                    : `“${bestLabel}” lowers the penalty to ${fmtMoney(best.penaltyTotal)}`}
                </span>{" "}
                (total taxes {fmtMoney(current.totalTaxes)} →{" "}
                {fmtMoney(best.totalTaxes)}; money left when your plan ends{" "}
                {fmtMoney(current.endBalance)} → {fmtMoney(best.endBalance)}).
                {best.value === "cashFirst" &&
                (values.cashReserveFloor || 0) > 0
                  ? ' “Use cash first” would also let your plan spend your cash reserve.'
                  : ""}
              </p>
            ) : (
              <p>
                <span className="font-semibold">
                  None of these choices avoids the penalty.
                </span>{" "}
                Your cash and brokerage money can’t cover all the years before 59½. Part-time work, lower spending or retiring later could help.
              </p>
            )}
          </div>
        )}
      </div>
      <NumberInput
        label={fieldLabel('cashReserveFloor')}
        value={values.cashReserveFloor || 0}
        onChange={onChange("cashReserveFloor")}
        disabled={!reserveActive}
        prefix="$"
        step={5000}
        note={!reserveActive}
        hint={
          reserveActive
            ? "Enter the amount to set aside in today’s dollars. Your plan adjusts it for inflation each year."
            : '“Use cash first” sets no cash aside. Choose another withdrawal order to set your cash reserve.'
        }
      />
      {reserveActive && (values.cashReserveFloor || 0) > 0 && (
        <div className="mb-3 mt-2 p-2 bg-slate-50 rounded border border-slate-200">
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={values.allowReserveAsLastResort === true}
              onChange={(e) =>
                onChange("allowReserveAsLastResort")(e.target.checked)
              }
              className="mt-0.5"
            />
            <div>
              <div className="text-xs font-medium text-slate-700">
                {fieldLabel('allowReserveAsLastResort')}</div>
              <div className="text-xs text-slate-500 mt-0.5">
                Leave this unchecked to protect your cash reserve even if other accounts can’t cover your expenses.
              </div>
            </div>
          </label>
        </div>
      )}
    </>
  );
}

function CoupleInputs({ couple, updateCouple, onSetting, onRoth, penaltyImpact = null }) {
  const { primary, spouse, shared } = normalizeCoupleInputs(couple);
  const sharedChange = (key) => updateCouple("shared", key);
  return (
    <>
      <SettingsPage id="taxes"><FinancialDetails values={shared} onChange={sharedChange} household /></SettingsPage>
      <SettingsPage id="basics">
        <div className="mb-3 rounded border border-indigo-200 bg-indigo-50 p-3 text-xs leading-relaxed text-indigo-900">
          Boxes marked “Shared” are for both of you. Each person also has their own boxes. We assume you file taxes together.
          <span className="mt-1 block">
            Retirement spending starts when the first of you retires. Healthcare costs start when each person retires. To see what happens if one of you dies first, enter a year of death in that person’s tax and account details.
          </span>
        </div>
      </SettingsPage>
      <SettingsPage id="savings"><Section title={accountSections.shared.title}
        description={accountSections.shared.description} {...balancesSummary(shared, 'shared')}>
        <BalanceInstructions/>
        <BalanceInput owner="shared" field="balanceCash"
          label={fieldLabel('balanceCash')}
          value={shared.balanceCash}
          onChange={sharedChange("balanceCash")}
          prefix="$"
          step={1000}
          info={TERM_HELP.hysa}
        />
        <BalanceInput owner="shared" field="balanceTaxable"
          label="Brokerage account (not a retirement account)"
          value={shared.balanceTaxable}
          onChange={sharedChange("balanceTaxable")}
          prefix="$"
          step={1000}
        />
        <BrokerageBasis value={shared.taxableBasisPct} onChange={sharedChange("taxableBasisPct")}/>
      </Section></SettingsPage>
      {(() => {
        // Staggered retirement: the household starts drawing down when the
        // FIRST spouse retires. If the other spouse keeps working but has no
        // salary entered, the projection funds full household spending from
        // the portfolio while still crediting that spouse's contributions.
        const primaryYears = primary.retirementAge - primary.currentAge;
        const spouseYears = spouse.retirementAge - spouse.currentAge;
        if (primaryYears === spouseYears) return null;
        const later = primaryYears > spouseYears ? primary : spouse;
        const laterLabel =
          (later === primary ? primary.name : spouse.name) ||
          (later === primary ? "Primary" : "Spouse");
        if ((later.salaryIncome || 0) > 0) return null;
        const gap = Math.abs(primaryYears - spouseYears);
        return (
          <SettingsPage id="income"><div className="mb-3 p-2 bg-amber-50 border border-amber-300 rounded text-xs text-amber-900">
            <strong>Check {laterLabel}’s pay.</strong> {laterLabel} plans to work {gap} more year{gap === 1 ? "" : "s"} after the first retirement. The plan counts no salary for that time. If you expect pay, enter it below.
          </div></SettingsPage>
        );
      })()}
      <CouplePersonInputs
        title="Primary"
        onRoth={onRoth}
        person={primary}
        onSetting={onSetting}
        shared={shared}
        onChange={(key) => updateCouple("primary", key)}
      />
      <CouplePersonInputs
        title="Spouse"
        onRoth={onRoth}
        person={spouse}
        onSetting={onSetting}
        shared={shared}
        onChange={(key) => updateCouple("spouse", key)}
      />
      <SettingsPage id="savings"><Section title={accountSections.reserve.title}
        description={accountSections.reserve.description} shared {...reserveSummary(shared)}>
        <CashStrategyInputs
          values={shared}
          onChange={sharedChange}
          earlyRetirement={
            Math.min(primary.retirementAge, spouse.retirementAge) < 59.5
          }
          penaltyImpact={penaltyImpact}
        />
      </Section></SettingsPage>
      <SettingsPage id="basics"><Section title="Growth and inflation" shared {...growthSummary(shared)}>
        <PctInput
          label="Growth per year before you retire"
          value={shared.preReturn}
          onChange={sharedChange("preReturn")}
          hint="The full growth rate. Do not subtract inflation."
        />
        <PctInput
          label="Growth per year after you retire"
          value={shared.postReturn}
          onChange={sharedChange("postReturn")}
        />
        <PctInput
          label={fieldLabel('cashReturn')}
          value={shared.cashReturn}
          onChange={sharedChange("cashReturn")}
          info={TERM_HELP.hysa}
        />
        <PctInput
          label="How fast prices rise each year (inflation)"
          value={shared.inflation}
          onChange={sharedChange("inflation")}
        />
        <SocialSecurityGrowth plan={shared} update={sharedChange} />
      </Section></SettingsPage>
      <SettingsPage id="special"><Section title="Market ups and downs" shared {...marketSummary(shared)}>
        <PctInput
          label="How much your investments swing in a year"
          value={shared.portfolioVolatility}
          onChange={sharedChange("portfolioVolatility")}
          hint="A higher number means bigger ups and downs. This is used only in “Simulate different markets”."
        />
        <PctInput
          label="Brokerage growth lost to taxes each year"
          value={shared.taxableAnnualTaxDrag}
          onChange={sharedChange("taxableAnnualTaxDrag")}
          hint="Estimate the cost of taxes on trades inside your funds. We calculate tax on interest, regular dividends and withdrawals separately."
        />
        <div className="mb-3 mt-2 p-2 bg-slate-50 rounded border border-slate-200">
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={shared.flexibleSpending !== false}
              onChange={(e) => sharedChange("flexibleSpending")(e.target.checked)}
              className="mt-0.5"
            />
            <div>
              <div className="text-xs font-medium text-slate-700">
                <TermLabel info={TERM_HELP.flexibleSpending}>
                  Spend less after a bad year </TermLabel>
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Cut everyday spending for one year after your portfolio value drops a lot. “Simulate different markets” shows your plan with and without this.
              </div>
            </div>
          </label>
        </div>
      </Section></SettingsPage>
      <SettingsPage id="taxes"><Section title="Your tax return" shared {...taxReturnSummary(shared)}>
        <NumberInput
          label="People on your tax return"
          value={shared.householdSize}
          onChange={sharedChange("householdSize")}
          hint="Count both of you and anyone you claim. We use this to estimate help with health insurance."
        />
      </Section></SettingsPage>
      <SettingsPage id="special"><InheritanceInputs plan={shared} calendar={{mode:'couple',couple}} change={sharedChange}
        years={Math.max(primary.planThroughAge - primary.currentAge, spouse.planThroughAge - spouse.currentAge)} /></SettingsPage>
    </>
  );
}

const focusOnOpen = element => element?.focus({ preventScroll: true });

export default function RetirementPlanner() {
  const [reading,setReading]=useState(()=>readPreferences());
  const compact = useCompactLayout(reading);
  const [setupSlot, setSetupSlot] = useState(null);
  const [setupFooter, setSetupFooter] = useState(null);
  const phone = usePhoneLayout();
  const [temporaryReading,setTemporaryReading]=useState(false);
  const [coverageRequest,requestCoverage]=useState(0);
  useEffect(()=>{
    const root=document.documentElement;
    if (reading.size==='standard') delete root.dataset.reading;
    else root.dataset.reading=reading.size;
    root.toggleAttribute('data-contrast',reading.contrast);
    root.toggleAttribute('data-space',reading.space);
    return ()=>{
      delete root.dataset.reading;
      root.removeAttribute('data-contrast');
      root.removeAttribute('data-space');
    };
  },[reading]);
  function changeReading(next) {
    setReading(next);
    if (next.simple && !reading.simple) setFullYearTable(false);
    try { localStorage.setItem(readingKey,JSON.stringify(next)); setTemporaryReading(false); }
    catch { setTemporaryReading(true); }
  }
  const [working, setInputs] = useState(() => normalizeInputs(PERSONAL_DEFAULTS));
  const sampleInputs = useMemo(()=>normalizeInputs(SAMPLE_INPUTS),[]);
  // Older tabs can still have an unsaved sample with the original account balances.
  const originalSample = useMemo(()=>normalizeInputs(DEFAULT_INPUTS),[]);
  const [forecast,setForecast] = useState('expected');
  const [profiles,setProfiles] = useState(null);
  const [rateDraft,setRateDraft] = useState({});
  const editingRates = Object.keys(rateDraft).length > 0;
  const [budgetDraftStatus,setBudgetDraftStatus] = useState(null);
  const budgetPending = !!budgetDraftStatus;
  const [propertyPending,setPropertyPending] = useState(false);
  const [debtPending,setDebtPending] = useState(false);
  const rothDraftRef=useRef(null);
  const [selectedMonth,setSelectedMonth] = useState(null);
  const [sourceDialog,setSourceDialog] = useState(null);
  const [sourceResult,setSourceResult] = useState(null);
  const [monthOrigin,setMonthOrigin] = useState(null);
  const budgetExclusion = 'Saving now leaves out your budget draft. To include it, cancel, choose Apply budget in Spending, then choose Save changes.';
  const [compareIds,setCompareIds] = useState([]);
  const previewing = forecast !== 'expected';
  const inputs = useMemo(() => applyForecast(working,forecast,profiles),[working,forecast,profiles]);
  const resetForecast = () => { setForecast('expected'); setProfiles(null); setRateDraft({}); };
  async function switchForecast(value) {
    if (value===forecast) return;
    if (editingRates && !await confirmAction('Switch forecasts and discard the rates you haven’t applied? To keep them, cancel and choose Apply rates.', 'Discard and switch')) return;
    setRateDraft({});
    setForecast(value);
  }
  const [showRealDollars, setShowRealDollars] = useState(false);
  const [activeTab, setActiveTab] = useState("plan");
  const compactSettings = compact && activeTab === 'settings';
  const [printing, setPrinting] = useState(false);
  const [printSource, setPrintSource] = useState(null);
  const [draftMessage,setDraftMessage]=useState('');
  const [pendingPlan,setPendingPlan] = useState(null);
  const showCharts = activeTab === 'plan' || (printing && activeTab !== 'savedCompare');
  const showPortfolio = activeTab === 'portfolio' || (printing && showCharts);
  const showMilestones = showCharts || showPortfolio;
  useEffect(()=>{
    const media = window.matchMedia('print');
    const update = () => setPrinting(media.matches);
    media.addEventListener('change',update);
    return () => media.removeEventListener('change',update);
  },[]);
  const [baselineInputs, setBaselineInputs] = useState(() => captureBaseline(normalizeInputs(PERSONAL_DEFAULTS)));
  const [reviewRequest, setReviewRequest] = useState(0);
  const [settingsTarget, setSettingsTarget] = useState(null);
  const [selectedYear, setSelectedYear] = useState(null);
  const [savingsPeriod, setSavingsPeriod] = useState(null);
  const [savingsView,setSavingsView]=useState({});
  const [yearTab, setYearTab] = useState('summary');
  const [fullYearTable, setFullYearTable] = useState(false);
  const [showAllYears, setShowAllYears] = useState(false);
  const sidebarSize = useSidebarSize();
  const [scenarioRequest, setScenarioRequest] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [settingsPage, setSettingsPage] = useState('basics');
  const [visit, setVisit] = useState(0);
  // A fresh visit can reuse a mounted page. Leave its draft and form controls intact.
  // Back and Forward restore the previous view without starting another visit.
  useLayoutEffect(() => { collapseSections(document.querySelector('.workspace-content')); }, [visit]);
  const [menuSections, setMenuSections] = useState([]);
  const [searchTarget, setSearchTarget] = useState(null);
  const [reportSection,setReportSection]=useState(null);
  const reportRequest=useRef(0);
  const [anchor,setAnchor]=useState(null);
  const jumpRequest=useRef(0);
  const [jumpNote,setJumpNote]=useState('');
  const updateMenuSections = useCallback(next => setMenuSections(old => JSON.stringify(old) === JSON.stringify(next) ? old : next), []);
  const [changesOpen, setChangesOpen] = useState(false);
  const [saveProblem, setSaveError] = useState('');
  const saveError = saveProblem?.message ?? saveProblem;
  const workspaceRef = useRef(null);
  const reviewTrigger = useRef(null);
  const [entry,setEntry] = useState('loading');
  const trail=usePlannerTrail(entry==='workspace',
    {activeTab,settingsPage,reviewOpen:activeTab==='settings' && !!reviewRequest,selectedYear,selectedMonth,monthOrigin,selectedYearLabel:selectedYear?yearLabel(selectedYear,inputs):null,yearTab,showAllYears,fullYearTable,compareIds,searchTarget,changesOpen,anchor,reportSection},
    previous=>{
      setSourceDialog(null);
      setSourceResult(null);
      setSelectedMonth(previous.selectedMonth);
      setMonthOrigin(previous.monthOrigin);
      setAnchor(previous.anchor);
      setJumpNote('');
      setSettingsTarget(null);
      setReviewRequest(previous.reviewOpen ? 1 : 0);
      setActiveTab(previous.activeTab);
      setSettingsPage(previous.settingsPage);
      setSelectedYear(previous.selectedYear);
      setYearTab(previous.yearTab);
      setShowAllYears(previous.showAllYears);
      setFullYearTable(previous.fullYearTable);
      setCompareIds(previous.compareIds);
      if(previous.activeTab==='reports' && previous.reportSection && previous.reportSection!==reportSection) {
        setSearchTarget({reportRange:{section:previous.reportSection,keepRange:true,request:++reportRequest.current}});
      } else setSearchTarget(previous.searchTarget);
      setChangesOpen(previous.changesOpen);
      setChatOpen(false);
    },workspaceRef);
  const pageProps={active:activeTab,keep:printSource ? new Set([...trail.keep, printSource.tab]) : trail.keep};
  useLayoutEffect(()=>{
    if (!printSource || printSource.tab!==activeTab) return;
    window.scrollTo({top:printSource.top,behavior:'instant'});
    document.querySelector('.page-navigation .save-pdf')?.focus({preventScroll:true});
    setPrintSource(null);
  },[activeTab,printSource]);
  const navigate = (destination, detail=false) => {
    // Opening the list on the same page must leave the user's editors and drafts in place.
    if (destination==='history' && activeTab==='settings') {
      setSettingsTarget(null);
      setReviewRequest(value=>value+1);
      return;
    }
    if (destination!==activeTab || detail) trail.remember();
    setSourceResult(null);
    setMonthOrigin(null);
    setVisit(n=>n+1);
    setGuideChoices({});
    setAnchor(null);
    setJumpNote('');
    setSearchTarget(null);
    setSettingsTarget(null);
    const expense = spendingSections[destination];
    if (expense) {
      setSettingsPage('spending');
      setSettingsTarget({title:expense});
    }
    setActiveTab(destination === 'history' || expense ? 'settings' : destination);
    setReviewRequest(destination==='history' ? 1 : 0);
    requestAnimationFrame(() => {
      window.scrollTo({top:0});
      const heading = workspaceRef.current;
      if (!heading) return;
      heading.focus({preventScroll:true});
      // Setup and large text can push the heading below the visible content.
      const bottomInset = parseFloat(document.documentElement.style.getPropertyValue('--cue-height')) || 0;
      if (heading.getBoundingClientRect().bottom > window.innerHeight - bottomInset - 8) {
        scrollToWorkspaceElement(heading);
      }
    });
  };
  const openSettingsPage = page => {
    navigate(page ? 'settings' : 'plan',page && page!==settingsPage);
    if (page) setSettingsPage(page);
  };
  const openSection = (tab, title) => {
    navigate(tab,true);
    const target=tab==='settings' && menuSections.find(section=>section.title===title);
    if (target) setSettingsPage(target.page);
    setSettingsTarget({ title });
    // Edit my plan finds the section itself, because it may be on another of its pages.
    if (tab !== 'settings' && !spendingSections[tab]) requestAnimationFrame(() => revealSection(findSection(document, title)));
  };
  // Keep one active set of inputs. Quick edits opens next to the results.
  const showChanges = changesOpen && activeTab !== 'settings';
  const toggleChanges = () => {
    if (activeTab === 'settings') {
      // Not navigate(): that would move focus out of the panel as it opens.
      trail.remember();
      setSettingsTarget(null);
      setReviewRequest(0);
      setActiveTab('plan');
      window.scrollTo({ top: 0 });
    }
    setChangesOpen(!showChanges);
    setChatOpen(false);
  };
  const closeChanges = () => {
    setChangesOpen(false);
    const opener = [document.getElementById('try-changes-button'), document.querySelector('.planner-menu-toggle')]
      .find(button=>button?.getClientRects().length);
    (opener || workspaceRef.current)?.focus();
  };
  useEffect(() => {
    let opened = [];
    const prepare = () => {
      if (document.querySelector('.workspace-reports')) return;
      opened = [...document.querySelectorAll('details:not([open])')].filter(el=>!el.closest('.planner-page[hidden]'));
      opened.forEach(el => { el.open = true; });
    };
    const restore = () => { opened.forEach(el => { el.open = false; }); opened=[]; };
    window.addEventListener('beforeprint', prepare);
    window.addEventListener('afterprint', restore);
    return () => { window.removeEventListener('beforeprint', prepare); window.removeEventListener('afterprint', restore); };
  }, []);
  const [mcRunning, setMcRunning] = useState(false);
  const [mcResults, setMcResults] = useState(null);
  // Inputs snapshot at the moment Monte Carlo last ran. Any input change
  // replaces the inputs object, so identity inequality means "stale".
  const mcInputsRef = useRef(null);
  const [saveStatus, setSaveStatus] = useState("idle"); // idle | saving | saved | cleared
  const [diagnostics, setDiagnostics] = useState(null);
  // Controls the "Load Settings from Text" modal (opened from the toolbar).
  const [showImport, setShowImport] = useState(false);
  // Named scenarios persisted in this browser only.
  const [savedScenarios, setSavedScenarios] = useState([]);
  const available = useMemo(() => visiblePlans(savedScenarios),[savedScenarios]);
  const [activeScenarioId, setActiveScenarioId] = useState(null);
  const [setupDraftKey, setSetupDraftKey] = useState(0);
  const editorKey = JSON.stringify([activeScenarioId,setupDraftKey,inputs.mode]);
  // Keep unfinished estate fields out of the validated plan, even across page changes.
  const [estateDraft,setEstateDraft] = useState(null);
  const incompleteEstate = estateDraft?.key===editorKey ? estateDraft.settings : null;
  const estateReviewLink = useRef(null);
  const [saveBaseline, setSaveBaseline] = useState(() => normalizeInputs(PERSONAL_DEFAULTS));
  // New and imported plans still need a first save, even at their starting figures.
  const [draftStart, setDraftStart] = useState(null);
  const [storeReady, setStoreReady] = useState(false);
  const [guided,setGuided] = useState(false);
  const [view,setView] = useState(()=>readView());
  const [temporaryView,setTemporaryView] = useState(false);
  const [guideChoices,setGuideChoices] = useState({});
  const [help,setHelp] = useState(null);
  const beginner = view==='beginner';
  const sectionName=activeTab==='settings' ? SETTINGS_PAGES.find(([id])=>id===settingsPage)?.[1] : null;
  const screenName=entry==='workspace' ? sectionName || PAGE_TITLES[activeTab] : 'Plan setup';
  useEffect(()=>{ document.title=screenName+' · Retirement Planner'; },[screenName]);
  function changeView(mode) {
    setView(mode);
    setTemporaryView(!rememberView(mode));
    setGuideChoices(phone && activeTab==='plan' ? {plan:mode==='beginner'} : {});
  }
  const savingRef = useRef(false);
  const activeScenario = useMemo(
    () => savedScenarios.find((s) => s.id === activeScenarioId) ?? null,
    [savedScenarios, activeScenarioId],
  );
  const storeSession = useRef(null);
  const [canRestore, setCanRestore] = useState(false);
  const problem = useMemo(() => inputProblem(inputs), [inputs]);
  const validationIssue = problem?.message;
  const conflict = problem?.label ? problem : null;
  const hasPlanChanges = (!activeScenarioId && !!draftStart) || hasSettingsChanges(working, saveBaseline);
  const isDirty = hasPlanChanges || !!incompleteEstate;
  const hasPendingEdits = isDirty || profiles || editingRates || budgetPending || debtPending || propertyPending;
  useLayoutEffect(()=>{
    if (entry!=='workspace' || !storeReady) return;
    const changed=hasPlanChanges || profiles || previewing;
    const kept=writeDraft(changed?{working,id:activeScenarioId,baseline:saveBaseline,start:activeScenarioId?null:draftStart,forecast,profiles,rateDraft}:null);
    if (changed && (!kept || validationIssue)) setDraftMessage('Save or export a valid plan before reloading. This tab may not recover these edits.');
    else if (!changed) setDraftMessage('');
    else setDraftMessage(previous=>previous.startsWith('Save or export')?'':previous);
  },[entry,storeReady,hasPlanChanges,working,activeScenarioId,draftStart,saveBaseline,validationIssue,forecast,profiles,previewing,rateDraft]);
  const restorePoint = activeScenario ? saveBaseline : draftStart ?? saveBaseline;
  const canRevert = !!incompleteEstate || hasSettingsChanges(working, restorePoint);
  const revertDialog = useRef(null);
  const saveStateRef = useRef(null);
  function revertChanges() {
    if (savingRef.current || !canRevert) return;
    revertDialog.current.close();
    saveStateRef.current.focus();
    resetForecast();
    setEstateDraft(null);
    setInputs(captureBaseline(restorePoint));
    setMcResults(null);
    setDiagnostics(null);
  }
  useLayoutEffect(() => {
    const app = document.querySelector('.planner-app');
    const navigation = app?.querySelector('.planner-header');
    const actions = app?.querySelector('.planner-actions');
    const notices = app?.querySelector('.workspace-notices');
    const alerts = compact && app?.querySelector('.workspace-alerts');
    const menu = app?.querySelector('.planner-menu-toggle');
    if (!app || !navigation) return;
    const measure = () => {
      const stickyHeight = element => element && ['sticky','fixed'].includes(getComputedStyle(element).position)
        ? element.getBoundingClientRect().height : 0;
      const toolbarHeight = stickyHeight(navigation);
      const actionsBottom = toolbarHeight + stickyHeight(actions);
      app.style.setProperty('--workspace-toolbar-height', `${toolbarHeight}px`);
      app.style.setProperty('--workspace-actions-bottom', `${actionsBottom}px`);
      app.style.setProperty('--workspace-header-height', `${actionsBottom + stickyHeight(notices) + (menu?.offsetHeight || 0)}px`);
      // Alerts push the menu down at the top of the page but scroll away on jumps.
      if (alerts) app.style.setProperty('--workspace-alert-height', `${alerts.offsetHeight}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(navigation);
    if (actions) observer.observe(actions);
    if (notices) observer.observe(notices);
    if (alerts) observer.observe(alerts);
    if (menu) observer.observe(menu);
    window.addEventListener('resize',measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize',measure);
    };
  }, [entry, compact]);
  const invalidForSave = !!validationIssue || !!incompleteEstate;
  const canCreate = storeReady && !invalidForSave && saveStatus !== 'saving';
  const showSave = isDirty || previewing || !activeScenario;
  const review = useDecisionReview({saved:available,activeId:activeScenarioId,inputs,
    draft:showSave ? inputs : null,draftLabel:previewing ? forecastNames[forecast]+' preview' : undefined,
    selected:compareIds,setSelected:setCompareIds,active:activeTab==='savedCompare' || activeTab==='reports'});
  const canSave = canCreate && showSave;
  const saveLabel = activeScenario?.isBase || previewing ? 'Save a copy' : activeScenario ? 'Save changes' : 'Save plan';
  useEffect(() => {
    // Keep keyboard users in the toolbar when saving removes the focused button.
    if (saveStatus === 'saved' && !showSave && !scenarioRequest && document.activeElement === document.body) {
      saveStateRef.current?.focus({preventScroll:true});
    }
  }, [saveStatus,showSave,scenarioRequest]);
  const isCouple = isCoupleMode(inputs);
  const displayInputs = useMemo(() => getDisplayInputs(inputs), [inputs]);
  const basisNeedsCorrection = invalidBasis(displayInputs.taxableBasisPct);
  const exclusionNeedsCorrection = validationIssue && Array.isArray(displayInputs.inheritances) &&
    displayInputs.inheritances.some(item => item?.kind==='retirement' &&
      item.account!=='annuity' && invalidNyExclusion(item.nyExclusionLimit));
  function fixInheritedExclusion() {
    openSearchResult({tab:'settings',page:'special',section:'Inherited retirement account / BCO',
      anchor:'[data-review-field="nyExclusionLimit"]'});
  }
  function fixBrokerageBasis() {
    openSearchResult({tab:'settings',page:'savings',anchor:'[data-brokerage-basis]',
      section:isCouple ? accountSections.shared.title : accountSections.balances.title});
  }
  function fixPlanEntry() {
    if (showChanges) closeChanges();
    if (incompleteEstate) return openSearchResult({tab:'estate',anchor:'[data-estate-correction]',title:'Estate entry'});
    fixValidationEntry();
  }
  function fixValidationEntry() {
    if (basisNeedsCorrection) return fixBrokerageBasis();
    if (exclusionNeedsCorrection) return fixInheritedExclusion();
    if (problem?.field==='rothConversions' && problem.index!=null) {
      const section=document.querySelector('.financial-details[data-review-owner="'+problem.owner+'"]');
      const element=section?.querySelector('[data-roth-entry="'+problem.index+'-'+problem.part+'"]');
      if (element) {navigate('settings',true); setSettingsTarget({element}); return;}
    }
    if (problem?.field) return openSetting({owner:problem.owner,fields:[problem.field]});
    if (conflict?.page==='savings') {
      const element=document.querySelector('.settings-editor [data-balance] .accounts-alert button');
      if (element) {navigate('settings',true); setSettingsTarget({element}); return;}
    }
    if (conflict?.page==='special' && conflict.index!=null) {
      const element=document.querySelector('.settings-editor [data-inheritance-index="'+conflict.index+'"] input');
      if (element) {navigate('settings',true); setSettingsTarget({element}); return;}
    }
    if (conflict?.tab) return navigate(conflict.tab);
    if (conflict?.page) return openSettingsPage(conflict.page);
    document.getElementById('plan-validation')?.focus();
  }
  const hasShock = displayInputs.retirementShockRate != null;
  const results = useMemo(() => simulatePlan(inputs, {explainFunding:true,explainCalendar:true}), [inputs]);
  const baseline = useMemo(() => ({inputs: baselineInputs, results: simulatePlan(baselineInputs)}), [baselineInputs]);
  const comparison = useMemo(() => compareBaseline(baseline, inputs, results), [baseline, inputs, results]);
  const spendingResult = useSpendingSearch(inputs, entry==='workspace' && !results.summary.blocked);
  const maxSustainableSpending = spendingResult?.status==='grid' && results.summary.calculationValid ? spendingResult.amount : null;
  // Early retirees: run the projection under each cash-withdrawal order so
  // the UI can state definitively what the chosen order costs in 10%
  // penalties and which order minimizes them.
  const cashStrategyImpact = useMemo(() => {
    if (getDisplayInputs(inputs).retirementAge >= 59.5) return null;
    return compareCashStrategies(inputs);
  }, [inputs]);

  // Stale MC results are withheld from the narrative so it never quotes a
  // success rate computed from inputs that no longer exist.
  const planNarrative = useMemo(
    () =>
      generatePlanNarrative(
        displayInputs,
        results,
        mcResults && mcInputsRef.current === inputs ? mcResults : null,
        maxSustainableSpending,
      ),
    [displayInputs, results, mcResults, inputs, maxSustainableSpending],
  );

  // Load the scenario store on mount and restore the active scenario's inputs.
  useEffect(() => {
    let mounted = true;
    const conflict = event => {
      if ((event.key === STORE_KEY || event.key === null) && storeSession.current?.raw !== event.newValue) {
        setSaveError({message:'Saved plans changed in another tab. Export your edits before reloading this tab.',action:'export'});
        setStoreReady(false);
      }
    };
    window.addEventListener('storage',conflict);
    Promise.resolve().then(() => openStore(browserStorage())).then(session => {
      if (!mounted) return;
      storeSession.current = session;
      setCanRestore(session.recoverable);
      if (session.damaged) {
        setEntry('workspace');
        setSaveError(session.recoverable
          ? {message:'We couldn’t read your saved plans. Saving is paused. You can recover the previous save and reload the planner.',action:'recover'}
          : 'We couldn’t read your saved plans or find a previous save. Saving is paused. If you have a complete backup, open the planner in a fresh browser profile and choose Back up or restore everything.');
        return;
      }
      const store = session.store;
      setSavedScenarios(store.scenarios);
      setActiveScenarioId(store.activeScenarioId);
      const active = store.scenarios.find(s => s.id === store.activeScenarioId);
      const draft=readDraft(active,active?normalizeInputs(active.inputs):sampleInputs);
      if (draft) {
        setActiveScenarioId(draft.id);
        setInputs(draft.working);
        if (Object.hasOwn(forecastNames,draft.forecast)) {
          setForecast(draft.forecast);
          setProfiles(draft.profiles);
          if (draft.forecast!=='expected') setRateDraft(restoreRateDraft(draft.rateDraft));
        }
        setSaveBaseline(draft.start ?? draft.baseline);
        setDraftStart(draft.start);
        setBaselineInputs(captureBaseline(draft.start??draft.baseline));
        setDraftMessage('Restored unsaved edits from this tab. Save your plan to keep them.');
        setEntry('workspace');
        setStoreReady(true);
        return;
      }
      setEntry(store.scenarios.length ? 'workspace' : 'setup');
      if (!active && store.scenarios.length) setActiveTab('center');
      if (active) {
        const restored = normalizeInputs(active.inputs);
        setInputs(restored);
        setBaselineInputs(captureBaseline(restored));
        setSaveBaseline(restored);
      }
      setStoreReady(true);
    }).catch(() => {
      if (mounted) {
        setEntry('setup');
        setSaveError({message:'This browser can’t save plans. Allow this site to store data or export your current plan before leaving.',action:'export'});
      }
    });
    return () => {
      mounted = false;
      window.removeEventListener('storage',conflict);
    };
  }, [sampleInputs]);

  const persistStore = async (nextScenarios, nextActiveId, status = "saved") => {
    if (savingRef.current || !storeReady) return false;
    savingRef.current = true;
    setSaveStatus('saving');
    try {
      const session = await writeStore(browserStorage(),storeSession.current,{
        version:1,scenarios:nextScenarios,activeScenarioId:nextActiveId,
      });
      storeSession.current = session;
      setCanRestore(session.recoverable);
      setSavedScenarios(nextScenarios);
      setActiveScenarioId(nextActiveId);
      if (status === 'saved') {
        const saved = nextScenarios.find(s => s.id === nextActiveId);
        if (saved) setSaveBaseline(normalizeInputs(saved.inputs));
      }
      setSaveStatus(status);
      setSaveError('');
      setTimeout(() => setSaveStatus("idle"), 2500);
      return true;
    } catch (error) {
      const reason = error.name==='QuotaExceededError' ? 'This browser is out of storage space.'
        : error instanceof DOMException ? 'Allow this site to store data in your browser and try again.' : error.message;
      setSaveError({message:`Could not save. ${reason}`,action:'export'});
      setSaveStatus('idle');
      return false;
    } finally { savingRef.current = false; }
  };

  const restoreBackup = async () => {
    if (savingRef.current || !await confirmAction("Restore the previous saved plans and reload? Unsaved edits will be lost.")) return;
    savingRef.current = true;
    try {
      await writeStore(browserStorage(),storeSession.current,null,true);
      writeDraft(null);
      window.location.reload();
    } catch (error) {
      setSaveError({message:`Could not restore. ${error.message} Check that this browser allows saved data and try again.`,action:'recover'});
    } finally { savingRef.current = false; }
  };

  // Save current inputs into the active scenario (or create one if none).
  const handleSaveScenario = async (afterSave) => {
    if (!canSave || savingRef.current) return;
    if (!activeScenario || activeScenario.isBase || previewing) {
      return requestNewPlan(afterSave);
    }
    if (budgetPending && !await confirmAction(budgetExclusion,'Save applied changes')) return;
    const next = savedScenarios.map((s) =>
      s.id === activeScenario.id
        ? { ...s, inputs, savedAt: Date.now() }
        : s,
    );
    if (await persistStore(next, activeScenario.id)) await afterSave?.(next);
  };

  // Create a new named scenario from the current inputs and make it active.
  const handleSaveAsScenario = () => requestNewPlan();
  const requestNewPlan = (afterSave, keepOpen=false) => {
    if (!canCreate || savingRef.current) return;
    const suggested =
      savedScenarios.length === 0
        ? "My plan"
        : `Plan ${savedScenarios.length + 1}`;
    const editedProfiles = editingRates ? forecastEdits(profiles,forecast,rateDraft) : profiles;
    const source = editingRates && editedProfiles ? applyForecast(working,forecast,editedProfiles) : inputs;
    if (previewing) {
      if (editingRates && !editedProfiles) {
        navigate('forecast');
        requestAnimationFrame(()=>document.querySelector('.forecast-editor input[aria-invalid=true]')?.focus());
        return;
      }
      const issue = forecastOutcome(source).issue;
      if (issue) {
        setSaveError(issue);
        return;
      }
    }
    setSaveError('');
    setScenarioRequest({kind:keepOpen?'snapshot':'new', afterSave, source, editedProfiles, copyFrom:'current',
      openAfterSave:afterSave ? pendingPlan?.name : null,
      forecastName:previewing ? forecastNames[forecast] : null, edited:editingRates, budgetPending,
      initial:previewing ? forecastNames[forecast] + ' forecast' : suggested});
  };

  const saveSnapshot = (source, name, copyFrom='alternative', fromSample=isSample) => {
    if (incompleteEstate) return estateReviewLink.current?.focus();
    const issue = inputError(source);
    if (!storeReady || issue) {
      setSaveError(issue || {message:'Saving is unavailable. Export your current plan before leaving.',action:'export'});
      return;
    }
    // Save the exact figures behind the selected preview or saved record.
    // Reapplying a different forecast here could change the result being copied.
    setSaveError('');
    setScenarioRequest({kind:'snapshot',initial:name.slice(0,100),source,copyFrom,fromSample,
      forecastName:previewing ? forecastNames[forecast] : null, ratesPending:editingRates, budgetPending});
  };
  const editScenario = async (item,action,details) => {
    if (action === 'base' && item.isBase && !await confirmAction('Allow changes to overwrite this saved plan again?')) return false;
    if (action === 'base' && !item.isBase && available.some(p => p.isBase) &&
      !await confirmAction('Make this the base instead? The previous base will no longer be protected.')) return false;
    try {
      const next = changeScenario(savedScenarios,item.id,action,details);
      const detach = action === 'archive' && !item.archived && activeScenarioId === item.id;
      if (detach && !await confirmAction('Archive the saved version? Your applied numbers will stay open as an unsaved plan.'+
        (budgetPending ? ' This discards your unapplied everyday budget. Cancel and apply it first to keep it.' : ''))) return false;
      const ok = await persistStore(next,detach ? null : activeScenarioId,'library');
      if (ok && detach) {
        setDraftMessage('');
        setDraftStart(saveBaseline);
        setSetupDraftKey(k=>k+1);
      }
      return ok;
    } catch (error) {
      setSaveError(error.message);
      return false;
    }
  };

  const submitScenarioName = async name => {
    if (scenarioRequest.kind === 'snapshot') {
      const copy = scenarioSnapshot(name,scenarioRequest.source,scenarioRequest.fromSample ?? isSample);
      if (!await persistStore([...savedScenarios,copy],activeScenarioId,'copy')) return;
      if (scenarioRequest.edited) {
        setProfiles(scenarioRequest.editedProfiles);
        setRateDraft({});
      }
    } else if (scenarioRequest.kind === 'delete' && activeScenario) {
      await deleteConfirmedScenario();
    } else if (scenarioRequest.kind === 'rename' && activeScenario) {
      await persistStore(savedScenarios.map(item => item.id === activeScenario.id ? {...item,name} : item), activeScenario.id);
    } else {
      if (!canCreate || savingRef.current) return;
      const scenario = scenarioSnapshot(name,scenarioRequest.source,isSample);
      const next=[...savedScenarios,scenario];
      const ok = await persistStore(next, scenario.id);
      if (!ok) return;
      if (!activeScenarioId) {
        const issue=saveDraftTracking(setupDraftKey,scenario.id);
        if (issue) setSaveError(issue);
      }
      if (previewing) {
        setInputs(scenarioRequest.source);
        setBaselineInputs(captureBaseline(scenarioRequest.source));
        resetForecast();
      }
      await scenarioRequest.afterSave?.(next);
    }
    setScenarioRequest(null);
  };

  // Switch to a saved scenario, loading its inputs as the working set.
  const handleSelectScenario = async (id, basics=false, setting=null) => {
    if (!id || savingRef.current) return;
    const scenario = available.find((s) => s.id === id);
    if (!scenario) return;
    const target={id,name:scenario.name,basics,setting};
    if (rothDraftRef.current===inputs && !await confirmAction('Opening a saved plan discards your unapplied Roth conversion edits. To keep them, cancel and review your draft in Roth conversions first.', 'Discard draft and continue')) return;
    if ((propertyPending || debtPending) && !await confirmAction('Opening a saved plan discards your unapplied property or loan changes. To keep them, cancel and apply the changes first.', 'Discard draft and continue')) return;
    if (budgetPending && !await confirmAction('Opening another plan discards the everyday budget draft. To keep it, cancel and apply the budget first.', 'Discard draft and continue')) return;
    if (isDirty || editingRates) return setPendingPlan(target);
    if (profiles && !await confirmAction("Discard your forecast settings and open this plan?")) return;
    return loadScenario(target,savedScenarios);
  };
  const loadScenario = async ({id,basics,setting},plans) => {
    const scenario=plans.find(item=>item.id===id);
    if (!scenario || !await persistStore(plans, id, "loaded")) return;
    setGuided(false);
    resetForecast();
    setInputs(normalizeInputs(scenario.inputs));
    setDraftStart(null);
    setDraftMessage('');
    setSetupDraftKey(k=>k+1);
    setMcResults(null);
    setBaselineInputs(captureBaseline(normalizeInputs(scenario.inputs)));

    setSaveBaseline(normalizeInputs(scenario.inputs));
    if (setting) openDifference(setting);
    else if (basics) openSettingsPage('basics');
  };

  const handleRenameScenario = () => {
    if (activeScenario) setScenarioRequest({kind:'rename', initial:activeScenario.name});
  };

  const handleDeleteScenario = () => {
    if (activeScenario) setScenarioRequest({kind:'delete', initial:activeScenario.name});
  };

  const deleteConfirmedScenario = async () => {
    if (!activeScenario || activeScenario.isBase) return;
    const next = savedScenarios.filter((s) => s.id !== activeScenario.id);
    const nextActiveId = visiblePlans(next)[0]?.id ?? null;
    const ok = await persistStore(next, nextActiveId, "cleared");
    if (!ok) return;
    const issue=removePlanTracking(activeScenario.id);
    if (issue) setSaveError(issue);
    resetForecast();
    setDraftMessage('');
    setDraftStart(null);
    setSetupDraftKey(k=>k+1);
    setMcResults(null);
    setDiagnostics(null);
    const nextActive = next.find(s=>s.id===nextActiveId);
    const restored = normalizeInputs(nextActive?.inputs ?? PERSONAL_DEFAULTS);
    setInputs(restored);
    setBaselineInputs(captureBaseline(restored));
    setSaveBaseline(restored);
    if (!nextActive) {
      writeDraft(null);
      if (next.length) navigate('center');
      else setEntry('setup');
    }
  };

  // Reset only the working inputs to built-in defaults; does not delete scenarios.
  const handleResetToDefaults = () => {
    if (savingRef.current) return;
    setGuided(false);
    resetForecast();
    setSetupDraftKey(k => k + 1);
    setDraftMessage('');
    setInputs(normalizeInputs(SAMPLE_INPUTS));
    setDraftStart(null);
    setMcResults(null);
    setBaselineInputs(captureBaseline(normalizeInputs(SAMPLE_INPUTS)));
    setSaveBaseline(normalizeInputs(SAMPLE_INPUTS));
    setActiveScenarioId(null);
    setSaveStatus("cleared");
    setTimeout(() => setSaveStatus("idle"), 2500);
  };

  // Apply a parsed settings block (from SettingsImport). Treated like editing
  // the inputs by hand: it becomes an unsaved working plan, and cached derived
  // results (Monte Carlo, diagnostics) are invalidated so they recompute.
  const handleImportSettings = (updates) => {
    if (savingRef.current) return;
    setGuided(false);
    resetForecast();
    setSetupDraftKey(k => k + 1);
    const imported = normalizeInputs(updates);
    setDraftMessage('');
    setSaveBaseline(imported);
    setBaselineInputs(captureBaseline(imported));
    setInputs(imported);
    setDraftStart(captureBaseline(imported));
    setActiveScenarioId(null);
    setMcResults(null);
    setDiagnostics(null);
  };

  const hasSavedScenarios = available.length > 0;

  // Compute scenario comparison — ages always derive from the user's own
  // retirement age (earlier hardcoded ages described plans nobody entered).
  const scenarios = useMemo(() => {
    const baseAge = isCouple ? inputs.couple.primary.retirementAge : displayInputs.retirementAge;
    const minAge = displayInputs.currentAge;
            const ages = scenarioAges(baseAge, minAge, isCouple, (isCouple ? inputs.couple.primary : inputs).retirementMonth);
    const spendingLevels = [
      Math.round(displayInputs.baseExpenses * 0.85),
      displayInputs.baseExpenses,
      Math.round(displayInputs.baseExpenses * 1.25),
    ];
    return compareScenarios(inputs, ages, spendingLevels);
  }, [displayInputs, inputs, isCouple]);

  const simulationWorker = useRef(null);
  const [simulationError, setSimulationError] = useState('');
  useEffect(()=>{
    setMcRunning(false);
    setSimulationError('');
    return ()=>simulationWorker.current?.terminate();
  },[inputs]);
  const runMC = () => {
    setMcRunning(true);
    setSimulationError('');
    const worker = new Worker(new URL('./finance/summary.worker.js',import.meta.url), {type:'module'});
    simulationWorker.current = worker;
    const finish = data => {
            // Extra results for the answer already on screen.
      if (data.fixes) { setMcResults(current => current && {...current, fixes: data.fixes}); worker.terminate(); return; }
      if (data.error) setSimulationError(data.error);
      else { mcInputsRef.current=inputs; setMcResults(data); }
            setMcRunning(false);
      if (data.error) worker.terminate();
    };
    worker.onmessage = ({data})=>finish(data);
    worker.onerror = ()=>finish({error:'The market test did not finish. Check your plan details and try again.'});
    worker.postMessage({kind:'simulation', inputs});
  };
  const mcStale = mcResults != null && mcInputsRef.current !== inputs;

  // A later edit in Basics or Quick edits supersedes just that forecast field.
  function reconcileRateDraft(field) {
    const key = field==='netProceeds' ? 'homeValue' : field;
    if (!Object.hasOwn(rateDraft,key)) return;
    setRateDraft(previous=>{
      const next = {...previous};
      delete next[key];
      return next;
    });
  }
  const updatePreview = (key,val) => {
    if (!previewing) return false;
    const next = editRate(working,forecast,profiles,key,val);
    if (next === profiles) return false;
    reconcileRateDraft(key);
    setProfiles(next);
    return true;
  };
  // Editors that return whole plans must not copy temporary rates back to Expected.
  const applyWorkingEdit = next => {
    if (!previewing) return setInputs(next);
    const shared = p => isCouple ? p.couple.shared : p;
    const target = {...shared(next)};
    let overrides = profiles;
    for (const field of ['preReturn','postReturn','cashReturn','inflation','healthInflation','ssCola','netProceeds']) {
      if (target[field] !== shared(inputs)[field]) {
        reconcileRateDraft(field);
        overrides = editRate(working,forecast,overrides,field,target[field]);
      }
      if (Object.hasOwn(shared(working),field)) target[field] = shared(working)[field];
      else delete target[field];
    }
    setProfiles(overrides);
    setInputs(isCouple ? {...next,couple:{...next.couple,shared:target}} : target);
  };
  const update = (key) => (val) => {
    if (!updatePreview(key,val)) setInputs(prev => updatePerson(prev,{[key]:val}));
  };

  const updateMode = async (mode) => {
    // Both household versions are saved together. Don't strand an invalid
    // percentage in a hidden version or copy it into a new household.
    if (basisNeedsCorrection) return fixBrokerageBasis();
    const preview=previewMode(working,mode);
    const warning = (budgetPending ? ' Switching discards your unapplied everyday budget.' : '') +
      (editingRates ? ' Switching discards your edited forecast rates.' : '');
    if (!preview || !await confirmAction(preview.message+warning)) return;
    resetForecast();
    setEstateDraft(null);
    setInputs(normalizeInputs(preview.next));
    setMcResults(null);
    setDiagnostics(null);
  };

  const updateCouple = (section, key) => (val) => {
    if (section === 'shared' && updatePreview(key,val)) return;
    setInputs((prev) => {
      const couple = {...prev.couple};
      if (section === 'shared') couple.shared = {...couple.shared,[key]:val};
      if (section !== 'shared' || key === 'projectionStartYear') {
        for (const person of ['primary','spouse']) {
          couple[person] = updatePerson(couple[person],person===section ? {[key]:val} : {},couple.shared.projectionStartYear ?? PROJECTION_START_YEAR);
        }
      }
      return {...prev,mode:'couple',coupleInitialized:true,couple};
    });
  };

  const applyChatChanges = async (changes) => {
    const result = buildAppliedInputChanges(inputs, changes);
    if (result.applied.length > 0) {
      const lines=result.applied.map(({field,previousValue,value}) => `${field}   ${previousValue ?? 'unknown'} → ${value}`);
      if (!await confirmAction(['Apply these edits to the current plan? Rates are shown as decimals.',...lines].join('\n'))) {
        return {applied:[],skipped:['Changes cancelled.']};
      }
      applyWorkingEdit(normalizeInputs({ ...inputs, ...result.updates }));
      setMcResults(null);
      setDiagnostics(null);
    }
    return result;
  };

  const reset = async () => {
    if (hasPendingEdits && !await confirmAction('Replace your unsaved edits and forecast settings with the “'+samplePlanName+'” sample plan? Saved plans will stay in this browser.','Use sample plan')) return;
    handleResetToDefaults();
  };

  const printReport = () => {
    if (activeTab === 'plan' || activeTab === 'savedCompare' || activeTab === 'reports') {
      window.print();
      return;
    }
    // The PDF shortcut on detail pages prints Summary. Keep the source page's
    // draft mounted and don't replay the field jump that originally opened it.
    const previousTab = activeTab;
    setPrintSource({tab:previousTab,top:window.scrollY});
    setSettingsTarget(null);
    setReviewRequest(0);
    const restore = () => setActiveTab(previousTab);
    window.addEventListener('afterprint', restore, {once:true});
    setActiveTab('plan');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      try { window.print(); }
      finally {
        window.removeEventListener('afterprint', restore);
        restore();
      }
    }));
  };

  const currentYear = results.yearlyData[0]?.year ?? PROJECTION_START_YEAR;
  const homeSale = homeSaleFor(inputs,results,showRealDollars);
  const deposits = new Map(inheritancesFor(inputs,results,showRealDollars).map(d=>[d.year,d]));
  const retirementRows = results.yearlyData.filter(row => row.phase !== 'accumulation');
  const inspectedRow = results.yearlyData.find(row => row.year === selectedYear) ?? retirementRows[0] ?? results.yearlyData[0];
  const openYear = year => {
    if (showAllYears) trail.remember();
    setSelectedYear(year);
    setShowAllYears(false);
    requestAnimationFrame(() => { window.scrollTo({top:0}); document.querySelector('.year-inspector h2')?.focus({preventScroll:true}); });
  };
  const openSetting = ({owner,fields,accountIndex}) => { navigate('settings',true); setSettingsTarget({owner,fields,accountIndex}); };
  const openDifference=target=>target.budget ? openBudgetEditor() : target.review ? navigate('history') : openSetting(target);
  const openWithdrawalSettings = () => openSection('settings', accountSections.reserve.title);
  // Convert a nominal value to today's dollars based on the year it occurs
  const adjust = (val, year) => {
    if (!showRealDollars) return val;
    return val / Math.pow(1 + displayInputs.inflation, year - currentYear);
  };
  // Adjust an entire row's financial fields
  const adjustRow = (row) => {
    if (deposits.has(row.year)) row={...row,inheritanceDeposit:deposits.get(row.year)};
    if (row.year===homeSale?.year) row={...row,homeSale};
    if (!showRealDollars) return row;
    const factor = 1 / Math.pow(1 + displayInputs.inflation, row.year - currentYear);
    const endingFactor = factor/(1+displayInputs.inflation);
    return {
      ...row,
      spending: row.spending * factor,
      wages: (row.wages || 0) * factor,
      ficaTax: (row.ficaTax || 0) * factor,
      partTime: row.partTime * factor,
      ss: row.ss * factor,
      pension: (row.pension || 0) * factor,
      netNeed: row.netNeed * factor,
      grossWithdrawal: row.grossWithdrawal * factor,
      fromCash: row.fromCash * factor,
      fromTaxable: row.fromTaxable * factor,
      from401k: row.from401k * factor,
      fromIra: row.fromIra * factor,
      fromRoth: row.fromRoth * factor,
      fromRoth401k: (row.fromRoth401k || 0) * factor,
      fromInherited: (row.fromInherited || 0) * factor,
      hsaWithdrawal: (row.hsaWithdrawal || 0) * factor,
      taxableHsaWithdrawal: (row.taxableHsaWithdrawal || 0) * factor,
      conversion: row.conversion * factor,
      iraConversion: row.ownerDetails
        ? { primary: (row.iraConversion?.primary || 0) * factor, spouse: (row.iraConversion?.spouse || 0) * factor }
        : (row.iraConversion || 0) * factor,
      tax: row.tax * factor,
      unmetCashFlow: (row.unmetCashFlow || 0) * factor,
      cash: row.cash * endingFactor,
      taxable: row.taxable * endingFactor,
      k401: row.k401 * endingFactor,
      tradIra: row.tradIra * endingFactor,
      roth: row.roth * endingFactor,
      hsa: row.hsa * endingFactor,
      inherited: (row.inherited || 0) * endingFactor,
      debtBalance: row.debtBalance * endingFactor,
      total: row.total * endingFactor,
      rmdAmount: (row.rmdAmount || 0) * factor,
      inheritedRmdAmount: (row.inheritedRmdAmount || 0) * factor,
      inheritedTaxable: (row.inheritedTaxable || 0) * factor,
      inheritedWithdrawalCharge: (row.inheritedWithdrawalCharge || 0) * factor,
      surplusToCash: (row.surplusToCash || 0) * factor,
      surplusToTaxable: (row.surplusToTaxable || 0) * factor,
      realizedGain: (row.realizedGain || 0) * factor,
      taxableSs: (row.taxableSs || 0) * factor,
      magi: (row.magi || 0) * factor,
      taxableBasisEnd: (row.taxableBasisEnd || 0) * factor,
      irmaaSurcharge: (row.irmaaSurcharge || 0) * factor,
      acaSubsidy: (row.acaSubsidy || 0) * factor,
      cashFloor: (row.cashFloor || 0) * factor,
      reserveUsed: (row.reserveUsed || 0) * factor,
      earlyPenalty: (row.earlyPenalty || 0) * factor,
      ownerDetails: scaleOwnerDetails(row.ownerDetails, factor),
    };
  };

  const employerPlanChartKey = isCouple ? "Workplace plans" : "401(k)";
  const baselineValues = baselineSeries(baseline, results.yearlyData, showRealDollars);
  const chartData = results.yearlyData.map((raw, index) => { const d = adjustRow(raw); return ({
    ...d,
    Baseline: baselineValues[index],
    age: d.age,
    Cash: d.cash,
    Taxable: d.taxable,
    [employerPlanChartKey]: d.k401,
    "Trad IRA": d.tradIra,
    Roth: d.roth,
    HSA: d.hsa,
    Inherited: d.inherited || 0,
    "Annual Spending": d.phase === "accumulation" ? null : d.spending,
  }); });

  const flowData = results.yearlyData
    .filter((d) => d.phase !== "accumulation")
    .map((raw) => { const d = adjustRow(raw); return ({
      ...d,
      age: d.age,
      "Part-Time": d.partTime,
      Salary: d.wages || 0,
      "Social Security": d.ss,
      Pension: d.pension || 0,
      Cash: d.fromCash,
      Taxable: d.fromTaxable,
      Inherited: d.fromInherited || 0,
      [employerPlanChartKey]: d.from401k,
      IRA: d.fromIra,
      Roth: d.fromRoth,
      HSA: d.hsaWithdrawal,
      Spending: d.spending,
      [NEED_KEY]: d.spending + d.tax,
      [GAP_LABEL]: d.unmetCashFlow,
      ownerDetails: d.ownerDetails,
    }); });
  const flowSale=flowData.find(row=>row.homeSale);
  const portfolioDeposits=[...deposits.values()];
  const flowDeposits=flowData.map(row=>row.inheritanceDeposit).filter(Boolean);
  const selectedPortfolio=chartData.find(row=>row.year===inspectedRow?.year);
  const selectedFlow=flowData.find(row=>row.year===inspectedRow?.year);
  const selectChartPoint=point=>{
    const year=point?.activePayload?.[0]?.payload?.year;
    if (year!=null) setSelectedYear(year);
  };
  const accountSeries=(cashFlow,inherited)=>[
    ['cash','Cash'],['taxable','Taxable'],...(inherited?[['inherited','Inherited']]:[]),
    ['k401',employerPlanChartKey],['tradIra',cashFlow?'IRA':'Trad IRA'],['roth','Roth'],['hsa','HSA'],
  ].map(([account,key])=>({key,color:accountColor(account),
    name:(cashFlow?withdrawalLabel:accountLabel)(account,isCouple)}));
  const balances=accountSeries(false,chartData.some(row=>row.Inherited>0));
  const withdrawals=accountSeries(true,(displayInputs.balanceInherited || 0)>0);
  const income=[
    {key:'Salary',color:incomeColor('wages')},
    {key:'Part-Time',color:incomeColor('partTime')},
    {key:'Social Security',color:incomeColor('ss')},
    ...(displayInputs.pensionIncome>0?[{key:'Pension',color:incomeColor('pension')}]:[]),
  ];
  const adjustedSpendableRows = isCouple
    ? results.yearlyData
        .filter((d) => d.phase !== "accumulation")
        .map((row) => adjustRow(row))
    : [];
  const s = results.summary;
  const reviewItems = useMemo(()=>buildReviewItems(s.modelNotices, inputs, s.blockers, results.yearlyData), [inputs, s, results.yearlyData]);
  const shortfall = computeShortfallInfo(results);
  const portfolioMarkers=useMemo(()=>{
    if (!showMilestones) return [];
    const events=timelineEvents(inputs,results,showRealDollars);
    // If payments are already under way, the claim date may predate the plan.
    const firstPayment=results.yearlyData.find(row=>row.ss>0)?.year;
    if (firstPayment && !events.some(e=>e.type==='social' && e.year===firstPayment)) {
      events.push({year:firstPayment,type:'social',label:firstPayment===results.yearlyData[0].year
        ? 'Social Security in first year':'First Social Security payment'});
      events.sort((a,b)=>a.year-b.year);
    }
    return events;
  },[inputs,results,showRealDollars,showMilestones]);
  const flowMarkers=portfolioMarkers.filter(event=>flowData.some(row=>row.year===event.year));
  const chatProfile = useMemo(
    () => buildChatProfile(inputs, results),
    [inputs, results],
  );
  const currentContributionLimits = getContributionLimits(
    displayInputs.currentAge,
    displayInputs.projectionStartYear ?? PROJECTION_START_YEAR,
    displayInputs.inflation,
    inputs.hsaCoverage === 'family' ? 2 : 1,
  );
  const retirementCompositionMaximum = Math.max(1, ...retirementRows
    .map(row => { const d=adjustRow(row); return d.total+(d.debtBalance || 0); }));
  const yearChoices = results.yearlyData.map(row => ({
    inheritance: deposits.has(row.year),
    homeSale: row.year===homeSale?.year,
    value: fmtMoney(adjustRow(row).total), short: hasYearGap(row, results.summary),
  }));
  // For an already-retired user the "portfolio at retirement" metric describes
  // the end of the first projected year, which happens at the current age.
  const retirementDisplayAge = Math.max(
    displayInputs.retirementAge,
    displayInputs.currentAge,
  );
  const dollarBasis = showRealDollars ? "Today's dollars" : 'Future dollars';
  const isSample = activeScenario ? activeScenario.fromSample===true : !draftStart &&
    (!hasSettingsChanges(saveBaseline,sampleInputs) || !hasSettingsChanges(saveBaseline,originalSample));
  const scenarioLabel = activeScenario?.name ?? (isSample ? (isDirty ? 'Edited sample plan' : samplePlanName+' (sample)') : 'Unsaved plan');
  function saveMessage() {
    if (saveStatus === 'saving') return 'Saving…';
    if (invalidForSave) return <button type="button" className="text-action" onClick={fixPlanEntry}
      aria-describedby={validationIssue && !incompleteEstate ? 'plan-validation' : undefined}>
      {incompleteEstate ? 'Fix estate entry' : conflict?.label || (problem.field ? 'Fix '+fieldLabel(problem.field) : 'Review entry to save')}</button>;
    if (editingRates) return 'Forecast rates edited';
    if (budgetPending && !canRevert && activeScenario && storeReady && !previewing) {
      const invalid=budgetDraftStatus==='invalid';
      return <span className="budget-guidance">Plan saved ·{' '}
        <button type="button" aria-describedby="budget-next-step" onClick={()=>{
          if (showChanges) closeChanges();
          openBudgetEditor(invalid ? 'fix' : 'apply');
        }}>{invalid ? 'Fix budget draft' : 'Review budget draft'}</button>
        <span id="budget-next-step">{invalid ? 'Correct the entry before applying your budget.' : 'Choose Apply budget, then '+saveLabel+'.'}</span>
      </span>;
    }
    if (canRevert) return 'Unsaved changes';
    if (previewing) return 'Forecast preview';
    if (!storeReady) return 'Saving paused';
    if (!activeScenario) return isSample ? 'Sample plan' : scenarioLabel;
    // Custom forecast settings are separate from the saved plan.
    return profiles ? 'Plan saved' : 'All changes saved';
  }
  // A view change within one year keeps the picker, filters and page history intact.
  const selectYearTab = tab => {
    setYearTab(tab);
    requestAnimationFrame(() => {
      const detail = document.querySelector('.workspace-years .year-inspector:not(.is-closed) .year-detail');
      const selected = detail?.querySelector('[role=tab][aria-selected=true]');
      if (!selected) return;
      selected.focus({preventScroll:true});
      // Leave the switcher in place when the new content is already in view.
      const panel = document.getElementById(selected.getAttribute('aria-controls'));
      if (detail.getBoundingClientRect().top < workspaceScrollOffset() - 2 ||
          panel.getBoundingClientRect().top > window.innerHeight - 160) {
        scrollToWorkspaceElement(detail);
        // A tall header and stacked labels may fill a short or zoomed viewport.
        if (selected.getBoundingClientRect().bottom > window.innerHeight) scrollToWorkspaceElement(selected);
      }
    });
  };
  const inspectYear = (year, tab = 'summary') => {
    if (activeTab === 'years' && !showAllYears && year === inspectedRow?.year) {
      selectYearTab(tab);
      return;
    }
    setShowAllYears(false);
    setSelectedYear(year ?? null);
    navigate('years',true);
    selectYearTab(tab);
  };
  const firstRetired = isCouple ? retirementRows[0] : chartData.find(row => row.age === retirementDisplayAge) ?? retirementRows[0];
  const inspectRetirement = () => inspectYear(firstRetired?.year);
  const guideKey = activeTab==='settings' ? settingsPage : activeTab;
  const openGuide = open => setGuideChoices(old=>({...old,[guideKey]:open}));
  const openGlossary = term => setHelp({kind:'glossary',term});
  const explain = (topic=focusTopic(activeTab,settingsPage,yearTab),year) => setHelp({kind:'numbers',topic,year});
  const openAssistant = () => {
    setChatOpen(true);
    setChangesOpen(false);
    requestAnimationFrame(()=>document.getElementById('plan-chat-title')?.focus());
  };
  const phoneSummary = activeTab==='plan' && phone && !printing;
  const pageHelp = <PageHelp key={visit} tab={activeTab} page={settingsPage} beginner={beginner} temporary={temporaryView} guided={guided} collapsible={phoneSummary}
    expanded={guideChoices[guideKey]} onToggle={openGuide} onGlossary={openGlossary} onGo={openSearchResult}/>;
  const pageNavigation = <PageNavigation active={activeTab} page={settingsPage} sections={menuSections} reading={trail.reading}
    compact={compact} setSetupSlot={setSetupSlot}
    couple={isCouple} reportSection={reportSection} yearTab={yearTab} beginner={beginner}
    table={showAllYears?(fullYearTable?'full':'compact'):null}
    onLink={openMenuLink} onSection={openSection} onPage={openSettingsPage} navigate={navigate}
    printReport={printReport} explain={explain}/>;
  function openBudgetEditor(part='current',index) {
    if (part==='draft') part=budgetDraftStatus==='invalid' ? 'fix' : budgetPending ? 'apply' : 'categories';
    if (part==='try') {
      if (!validationIssue && !missingBudget) return openMenuLink('compare',{anchor:'.scenario-custom input',label:'Try another amount'});
      part='test';
    }
    if (part==='annual' && !displayInputs.lifestyleBudget?.enabled) {
      setSourceResult(null);
      setSourceDialog({source:{tab:'lifestyle',field:'annual',label:'Edit annual amount'}});
      return;
    }
    const selector=budgetAnchor(part,index);
    const section=findSection(document,spendingSections.lifestyle);
    if (activeTab==='settings' && settingsPage==='spending' && section?.open) {
      const field=section.querySelector(selector);
      revealSection(field || section,!!field);
      return;
    }
    navigate('settings',true);
    setSettingsPage('spending');
    setSettingsTarget({title:spendingSections.lifestyle,anchor:selector});
  }
  function editCurrentBudget() {
    if (showChanges) closeChanges();
    openBudgetEditor(displayInputs.lifestyleBudget?.enabled || budgetPending ? 'current' : 'annual');
  }
  function openCalendar(topic,month=selectedMonth || 1) {
    navigate('settings',true);
    setSettingsPage('spending');
    setSelectedMonth(month);
    setSettingsTarget({title:COST_SECTIONS[5],anchor:'[data-month-detail="'+month+'"] [data-month-topic="'+topic+'"]'});
  }
  function openMonthlySource(source,context) {
    const {tab,index}=source;
    const deferred=tab==='lifestyle' && budgetPending || tab==='property' && propertyPending || tab==='debts' && debtPending;
    if (deferred || ['healthReport','taxReport','guardrails'].includes(tab) || (tab==='debts' && index==null && !displayInputs.creditCardDebt) ||
        (tab==='property' && index==null) || index<0) {
      navigate(tab,true);
      setMonthOrigin({month:context.month,year:context.year,label:context.label,editorKey,deferred});
      return;
    }
    setSourceResult(null);
    setSourceDialog({source,context});
  }
  function finishSourceEdit(next) {
    const {context}=sourceDialog;
    if (next) applyWorkingEdit(next);
    setSourceDialog(null);
    setSourceResult({context,applied:!!next,year:context?.year,editorKey,baseline:next || inputs});
    if (context) requestAnimationFrame(()=>{
      const button=document.querySelector('[data-budget-month="'+context.month+'"]');
      button?.focus({preventScroll:true});
      button?.scrollIntoView({block:'nearest',inline:'nearest'});
    });
  }
  function openSearchResult({tab,page,section,field,kind,yearTab,table,projectedYear,view,mode,stress,actionYear,reportRange,reportSection:requestedReport,tool,term,question,anchor,title,budgetPart,monthTopic}) {
    if (budgetPart) return budgetPart==='current' ? editCurrentBudget() : openBudgetEditor(budgetPart);
    if (monthTopic) return openCalendar(monthTopic);
    if (tab==='lifestyle' && !field && !anchor) return openBudgetEditor();
    if (table) return openMenuLink('years',{table});
    if (tool==='changes') {
      if (!showChanges) toggleChanges();
      else document.querySelector('.changes-heading h2')?.focus();
      return;
    }
    if (tool==='ai') return openAssistant();
    if (tool==='save') {
      const save = document.getElementById('save-current-plan');
      (save && !save.disabled ? save : saveStateRef.current)?.focus();
      return;
    }
    if (tool==='help' || tool==='actions') {
      const trigger=document.getElementById(tool==='help'?'planner-help-trigger':'plan-actions-trigger');
      trigger?.focus();
      if(trigger?.getAttribute('aria-expanded')!=='true') trigger?.click();
      return;
    }
    if (anchor && !(tab==='settings' && section)) return openMenuLink(tab,{anchor,label:title});
    if (requestedReport) return openMenuLink('reports',{reportSection:requestedReport});
    if (['questions','reading','backup'].includes(tool)) return setHelp({kind:tool,question});
    if (tool==='coverage') {
      if (!['plan','settings','budget'].includes(activeTab)) navigate('plan');
      requestCoverage(n=>n+1);
      return;
    }
    if (tool==='glossary') return openGlossary(term || '');
    if (tool==='numbers') return explain();
    if (tool==='guide') {
      openGuide(true);
      requestAnimationFrame(()=>{
        const guide=document.getElementById('page-guide-heading');
        guide?.scrollIntoView({block:'center'});
        guide?.focus({preventScroll:true});
      });
      return;
    }
    if (yearTab) {
      inspectYear(projectedYear ?? inspectedRow?.year,yearTab);
      setSearchTarget({yearTab});
      return;
    }
    if (tab==='settings' || spendingSections[tab]) {
      navigate('settings',true);
      setSettingsPage(spendingSections[tab] ? 'spending' : page || 'basics');
      const target=section || spendingSections[tab];
      if (target) setSettingsTarget({title:target, element:field?.element, anchor});
      return;
    }
    if (section) return openSection(tab,section);
    const detail=!!(kind || view!=null || mode || stress || actionYear || reportRange);
    navigate(tab,detail);
    if (detail) {
      // A cached Decision Center can still show a manually selected tab from an earlier visit.
      const revision=tab==='decisions' ? visit+1 : (searchTarget?.revision ?? 0)+1;
      setSearchTarget({kind,view,mode,stress,actionYear,reportRange,revision});
    }
  }
  function openMenuLink(tab,link) {
    const request=++jumpRequest.current;
    if (link.reportSection) {
      openSearchResult({tab,reportRange:{section:link.reportSection,keepRange:true,request:++reportRequest.current}});
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        const panel=findPageAnchor('.rr-page [role=tabpanel]');
        if(!panel) return;
        panel.focus({preventScroll:true});
        if(panel.getBoundingClientRect().top>window.innerHeight-360) scrollToWorkspaceElement(panel);
      }));
      return;
    }
    if (link.table) {
      navigate('years',true);
      setShowAllYears(true);
      setFullYearTable(link.table==='full');
      return;
    }
    if (!link.anchor) return openSearchResult({tab,...link});
    if (spendingSections[tab]) {
      navigate(tab,true);
      setSettingsTarget({title:spendingSections[tab],anchor:link.anchor});
      return;
    }
    if (link.anchor==='.pv-breakdown') setSavingsView({table:false,expanded:false});
    navigate(tab,true);
    if (tab==='roth' && activeTab==='roth' && findPageAnchor(link.anchor)) setSearchTarget(searchTarget);
    setAnchor(link.anchor);
    setJumpNote('');
    function revealTarget() {
      if(request!==jumpRequest.current) return;
      const container=document.querySelector('.workspace-'+tab+' .workspace-content');
      if(!container) return;
      const node=findPageAnchor(link.anchor);
      if(!node) {
        // The schedule comparison is computed in a local worker after the page opens.
        const loading=tab==='roth' && container.querySelector('.planner-page:not([hidden]) [data-roth-loading]');
        if(loading) {
          const observer=new MutationObserver(()=>{
            observer.disconnect();
            requestAnimationFrame(revealTarget);
          });
          observer.observe(loading.parentElement,{childList:true});
          return;
        }
        setAnchor(null);
        setJumpNote(link.anchor==='.pv-breakdown' && noExpenses
          ? 'Enter your expected retirement spending to see the portfolio breakdown.'
          : link.label+' isn’t available for this plan yet. Check the details below.');
        window.scrollTo({top:0});
        workspaceRef.current?.focus({preventScroll:true});
        return;
      }
      for(let parent=node;parent;parent=parent.parentElement) if(parent.tagName==='DETAILS') parent.open=true;
      const disclosure=node.querySelector(link.anchor===planExport.anchor ? '[data-collapse-on-visit]' : ':scope > .accounts-toggle');
      const folded=disclosure?.getAttribute('aria-expanded')==='false';
      if(folded) disclosure.click();
      const focus=disclosure || (node.matches('details')?node.querySelector('summary'):node);
      if(!focus.hasAttribute('tabindex') && !focus.matches('summary,button,input,textarea,select')) focus.tabIndex=-1;
      focus.focus({preventScroll:true});
      // Let an expanded panel at the end of a page create room for the jump.
      if (folded) requestAnimationFrame(()=>{
        if (request===jumpRequest.current && node.getClientRects().length) scrollToWorkspaceElement(node);
      });
      else scrollToWorkspaceElement(pageAnchorStart(node));
    }
    requestAnimationFrame(revealTarget);
  }
  const openRoth = (mode,owner) => openSearchResult({tab:'roth',mode,view:owner});
  const inspectRoth = () => openSection('settings', isCouple
    ? `${inputs.couple.primary.name || 'Primary'}: required withdrawals and Roth conversions`
    : rothSettingsTitle);
  const finalYear = results.yearlyData.at(-1)?.year ?? currentYear;
  // The closing balance includes the final year's inflation, even in a one-year plan.
  const finalYearPrices = Math.pow(1 + displayInputs.inflation, finalYear - currentYear + 1);
  const endingValueFuture = Number.isFinite(s.portfolioAtEnd) ? s.portfolioAtEnd : null;
  const endingValueToday = endingValueFuture === null ? null : endingValueFuture / finalYearPrices;
  const endingValue = showRealDollars ? endingValueToday : endingValueFuture;
  const priceComparison = `$1 today ≈ $${finalYearPrices.toFixed(2)}`;
  const depleted = s.currentTotal > 0 && s.portfolioAtEnd === 0 && shortfall.status === 'danger'
    && results.yearlyData.some(row => row.year === shortfall.firstShortfallYear && row.total <= 0);
  const planningProps = {inputs, results, real:showRealDollars, onYear:inspectYear, onPage:openSettingsPage,
    selectedMonth,onSelectMonth:month=>{setSelectedMonth(month);setSourceResult(null);},
    onMonthlySource:openMonthlySource,onDebtPending:setDebtPending,
    monthlyFeedback:sourceResult?.editorKey===editorKey && sourceResult.year===inspectedRow?.year &&
      !hasSettingsChanges(inputs,sourceResult.baseline) &&
      sourceResult.context?.month===selectedMonth ? monthFeedback(sourceResult,inputs,results.yearlyData) : '',
    eventPreview:{inputs,results,real:showRealDollars,spendingResult,budgetPending,propertyPending,
      onBudgetEdit:openBudgetEditor,
      appliedAnnual:sourceResult?.applied && !sourceResult.context && sourceResult.editorKey===editorKey && !hasSettingsChanges(inputs,sourceResult.baseline),
      onPropertyDraft:()=>openSection('budget',spendingSections.property),
      selectedYear:inspectedRow?.year,onApply:applyWorkingEdit,onSave:saveSnapshot},
    selectedYear:inspectedRow?.year,onSelectYear:setSelectedYear,onGo:openSearchResult, scenarioId:activeScenarioId,scenarioLabel,isSample,draftKey:setupDraftKey,
    onSetting:openSetting, onCost:title=>openSection('budget',title), onApply:applyWorkingEdit, onSave:saveSnapshot};
  const missingBudget = !validationIssue && results.yearlyData.length>0 && !hasRetirementSpending(inputs,results);
  const noExpenses = missingBudget && !displayInputs.baseExpenses &&
    !results.yearlyData.some(row=>row.phase!=='accumulation' && row.spending>0);
  const needsSpending = missingBudget && ['risk','compare','guardrails','strategies','decisions','stress'].includes(activeTab);
  const reviewSpending = () => navigate('lifestyle');
  const spendingHelp = budgetPending ? 'Choose Apply budget in Spending to include your draft in the plan.'
    : displayInputs.baseExpenses>0 ? 'Check category dates and spending phases. No everyday costs fall within your retirement years.'
    : 'Enter your expected spending or confirm $0 if you expect no everyday costs.';
  const spendingPrompt = <div className={needsSpending ? 'preview-note spending-needed' : 'preview-note'}>
    <div><strong>Everyday retirement costs are missing.</strong>{' '}
      {needsSpending && 'We need a budget to check whether your plan could cover the bills. '}{spendingHelp}</div>
    <button className={needsSpending?'primary-action':undefined} onClick={reviewSpending}>Review everyday costs →</button>
  </div>;
  const spendingNotice = displayInputs.lifestyleBudget?.enabled && (
    <div className="preview-note">
        <span><strong>{displayInputs.lifestyleBudget.level==='essential' ? 'Essentials only' : 'Essentials and extras'}</strong>{' '}
          <span className="block">Your retirement budget sets everyday costs by age.</span>
        </span>
      <button className="print:hidden" onClick={()=>navigate('lifestyle')}>Edit in Spending</button>
    </div>
  );
  const rateAvailable = Number.isFinite(s.year1WithdrawalRate);
  const overviewMetrics = <>
    <CompactMetric action="Retirement year" onOpen={inspectRetirement} onExplain={()=>explain('savings',firstRetired?.year)}
      label={`Portfolio value at age ${retirementDisplayAge}`} value={moneyMetric(Number.isFinite(s.portfolioAtRetirement) ? adjust(s.portfolioAtRetirement,currentYear+retirementDisplayAge-displayInputs.currentAge+1) : null)} basis={dollarBasis} tone="positive" detail={'This is what you would have at the end of your first year of retirement. You have '+fmtMoney(s.currentTotal)+' today.'} />
    <CompactMetric action="Final year" onOpen={() => inspectYear(chartData.at(-1)?.year)} onExplain={()=>explain('savings',chartData.at(-1)?.year)}
      label={`Portfolio value at age ${displayInputs.planThroughAge} (end)`} value={moneyMetric(endingValue, {depleted})} basis={dollarBasis} tone={depleted ? 'negative' : ''} detail={`This is what is left in your portfolio${Number.isFinite(endingValue) ? `: ${fmtMoneyFull(endingValue)}` : ''}. You could still have money left after a year when your income and available funds fell short. Check the outlook above for any gaps.`} />
    <CompactMetric action="See withdrawals" onOpen={() => inspectYear(firstRetired?.year, 'accounts')} onExplain={()=>explain('rate')}
      label="First-year withdrawal rate" value={rateAvailable ? fmtPct(s.year1WithdrawalRate) : 'Unavailable'}
      basis={rateAvailable ? 'Of your starting portfolio' : 'No positive starting balance'} tone="caution"
      detail={rateAvailable ? 'This is the share of your starting portfolio you’d withdraw in your first retirement year, including money for taxes. For a '+shortfall.retirementYears+'-year retirement, the planner uses '+fmtPct(shortfall.guideline)+' as a rough guide. Your actual spending and returns will matter too.'
        : 'A withdrawal rate needs a positive portfolio value at the start of retirement. You can still review withdrawals in dollars.'} />
    <CompactMetric action="Compare Roth options" onOpen={()=>openRoth('compare')} onExplain={()=>explain('roth')} role={moneyRole(s.totalConverted,'transfer')}
          label="Total moved to Roth" value={moneyMetric(s.totalConverted, {none:true})} basis="Whole plan · future dollars" detail={'By age '+displayInputs.planThroughAge+', you’d move a total of '+fmtMoneyFull(s.totalConverted)+' to Roth accounts. The plan estimates '+fmtMoney(s.totalTaxesPaid)+' in income taxes and penalties over that time, excluding payroll taxes. Both amounts are in future dollars.'} />
  </>;

  const closeTool=()=>setHelp(null);
  const showBackup=()=>setHelp({kind:'backup'});
  const showRestore=()=>setHelp({kind:'backup',restore:true});
  const showPlanImport=async()=>{
    if (entry==='workspace' && hasPendingEdits && !await confirmAction('Opening an imported plan will replace unsaved changes and forecast settings. Continue?')) return;
    setShowImport(true);
  };
  const exportPlan=()=>openMenuLink('plan',planExport);
  const showReading=()=>setHelp({kind:'reading'});
  const tools=<>
    {help?.kind==='reading' && <ReadingPreferences value={reading} temporary={temporaryReading} change={changeReading} onClose={closeTool}/>}
    {help?.kind==='backup' && <BackupCenter onClose={closeTool} initialRestore={help.restore} onImport={showPlanImport}
      dirty={isDirty || previewing || !!profiles} saving={saveStatus==='saving'}/>}
    {help?.kind==='questions' && <RetirementQuestions initial={help.question} inputs={inputs} results={results} real={showRealDollars}
      blocked={!!validationIssue} spendingHelp={missingBudget ? spendingHelp : null}
      onClose={closeTool} onGo={route=>{closeTool();openSearchResult(route);}} onSetting={target=>{closeTool();openSetting(target);}}/>}
  </>;
  if (entry==='loading') return <p className="planner-loading" role="status">Opening Retirement Planner…</p>;
  if (entry!=='workspace') {
    const begin = next=>{
      resetForecast();
      setInputs(next);
      setDraftStart(captureBaseline(next));
      setActiveScenarioId(null);
      setMcResults(null);
      setDiagnostics(null);
      setSetupDraftKey(k=>k+1);
      setBaselineInputs(captureBaseline(next));
      setDraftMessage('');
      setSaveBaseline(next);
      setGuided(true);
      if (!view) changeView('beginner');
      setEntry('workspace');
      openSettingsPage('basics');
    };
    return <>
      {tools}
      <PlanStart compact={compact} warning={saveError} onBackup={showBackup} onReading={showReading} onCreate={begin} onSample={()=>{handleResetToDefaults();setEntry('workspace');navigate('plan');}}
        onImport={()=>setShowImport(true)} onBack={entry==='new' ? ()=>setEntry('workspace') : null}/>
      <SettingsImport open={showImport} onRestore={showRestore}
        onApply={updates=>{
          handleImportSettings(updates);
          setEntry('imported');
        }}
        onClose={()=>{setShowImport(false);if (entry==='imported') {setEntry('workspace');openSettingsPage('basics');}}}/>
    </>;
  }
  const projection = showCharts && !noExpenses && !printing && s.calculationValid && <ProjectionExplorer key="projection" rows={chartData} raw={results.yearlyData}
    view={savingsView} onView={setSavingsView}
    selectedYear={inspectedRow?.year} onSelect={setSelectedYear} onYear={inspectYear} onGo={openSearchResult}
    range={savingsPeriod?.key===editorKey?savingsPeriod:null} onRange={range=>setSavingsPeriod(range && {...range,key:editorKey})}
    real={showRealDollars} inflation={displayInputs.inflation} events={portfolioMarkers}
    compare={comparison?.changed && !comparison.provisional && baseline.inputs.mode===inputs.mode}>
    <OutlookNotices notices={s.modelNotices} inputs={inputs} results={results} onSetting={openSetting} onYear={inspectYear} onGo={openSearchResult}/>
  </ProjectionExplorer>;
  const planStatus = activeTab !== 'savedCompare' && !noExpenses && <CompactOutlook missingBudget={missingBudget} reviewItems={reviewItems}
    rows={chartData} shortfall={shortfall} summary={s} hasShock={hasShock} isCouple={isCouple} scenario={scenarioLabel}
    onDashboard={() => navigate('plan')} onReview={activeTab==='settings' ? undefined : () => navigate('history')}
    simulationStatus={activeTab === 'risk' ? mcRunning ? 'Running the market test…' : mcStale ? 'Your plan changed. Run the market test again.' : mcResults ? 'Market test is up to date' : 'Market test not run yet' : undefined} />;
  const reviewPrompt = activeTab==='settings' && !reviewRequest && reviewItems.length>0 &&
    <ReviewPrompt reviews={reviewItems} triggerRef={reviewTrigger} onOpen={()=>navigate('history')}/>;
  const planSetup = <div key="setup" className="setup-panel contents">
    {compactSettings && planStatus}
    {compactSettings && reviewPrompt}
    <PlanSetup active={activeTab} page={settingsPage} onPage={openSettingsPage} onCost={planningProps.onCost} onSetting={openSetting} guided={guided}
      inputs={working} coverageRequest={coverageRequest} invalid={!!validationIssue || s.calculationValid===false}
      onNavigate={navigate} scenarioId={activeScenarioId} mode={inputs.mode} draftKey={setupDraftKey} saved={savedScenarios}
      footer={setupFooter} shortcut={(compact || phoneSummary) && activeTab==='plan' ? setupSlot : null}
      spending={(activeTab==='plan' || (compactSettings && settingsPage!=='spending')) && spendingNotice} />
  </div>;
  const tryMarketLoss = () => openSearchResult({tab:'stress',stress:'crash'});
  const phoneOutlook = phoneSummary && buildOutlook(chartData,shortfall,!validationIssue && s.calculationValid,missingBudget);
  const phoneAnswer = phoneSummary && <div className="phone-answer outlook-main print:hidden" data-tone={missingBudget?'caution':phoneOutlook.tone}>
    {validationIssue ? <button type="button" onClick={fixPlanEntry}>Review the entry blocking your results →</button>
      : missingBudget ? <><strong>Everyday retirement costs are missing.</strong>
        <button type="button" onClick={reviewSpending}>{budgetPending || displayInputs.baseExpenses>0 ? 'Review everyday costs' : 'Enter spending or confirm $0'} →</button></>
        : <><strong>{phoneOutlook.headline}{phoneOutlook.age!=null && ' '+phoneOutlook.age}
          {isCouple && phoneOutlook.age!=null && ' (first person)'}</strong>
          {confirmedZeroSpending(displayInputs) && <p>Everyday retirement costs are set to $0.</p>}
          <p>{hasShock ? 'Market shock' : 'Steady returns'} · {phoneOutlook.label}</p>
          {phoneOutlook.shortfallRow?.unmetCashFlow>0 && s.calculationValid && <p>Amount still needed in {phoneOutlook.shortfallRow.year} · {fmtMoneyFull(phoneOutlook.shortfallRow.unmetCashFlow)} in {dollarBasis.toLowerCase()}</p>}
        </>}
    {s.modelNotices?.length>0 && <button type="button" onClick={()=>navigate('history')}>
      Review {reviewItems.length===1 ? '1 item' : reviewItems.length+' items'} · {reviewTopics(reviewItems)} →
    </button>}
    {phoneOutlook.cautions?.length>0 && <p>{phoneOutlook.detail}</p>}
    {!validationIssue && !missingBudget && s.calculationValid && <div className="phone-outlook-actions">
      <OutlookActions outlook={phoneOutlook} onYear={inspectYear} onLoss={tryMarketLoss} onCompare={()=>navigate('compare')}/>
    </div>}
    <div ref={setSetupSlot}/>
  </div>;
  const dollarSwitch = <div className="dollar-switch" role="group" aria-label="Display dollars">
    <button aria-pressed={!showRealDollars} onClick={() => setShowRealDollars(false)}>Future dollars</button>
    <button aria-pressed={showRealDollars} onClick={() => setShowRealDollars(true)}>Today's dollars</button>
  </div>;
  const workspaceHeading = activeTab !== 'plan' && <div className="workspace-heading print:hidden">
    <div className="overview-heading">
      <div className="trail-heading">
        {trail.controls}
        <h2 ref={workspaceRef} tabIndex={-1}>{sectionName || PAGE_TITLES[activeTab]}</h2>
        {trail.location}
      </div>
      {compact && pageNavigation}
      {dollarSwitch}
    </div>
    {!compact && pageNavigation}
    {needsSpending && spendingPrompt}
    {pageHelp}
    {activeTab !== 'savedCompare' && noExpenses && !needsSpending && !(activeTab==='settings' && (guided || settingsPage==='spending')) &&
      !(activeTab==='years' && !showAllYears && inspectedRow && inspectedRow.phase!=='accumulation') && spendingPrompt}
    {!compactSettings && !needsSpending && planStatus}
    {confirmedZeroSpending(displayInputs) && <p>Everyday retirement costs are confirmed at $0. Other expenses still count.</p>}
  </div>;
  const quietSave = !showSave && !canRevert && !validationIssue && storeReady && saveStatus !== 'saving';
  const saveInHeader = compact || quietSave;
  const saveControls = <div className="plan-save" data-dirty={isDirty || budgetPending || editingRates}>
    <span ref={saveStateRef} className="save-state" role="status" tabIndex={-1} data-dirty={isDirty || budgetPending || editingRates}>
      {saveMessage()}
    </span>
    {canRevert && <button type="button" className="revert-changes" aria-haspopup="dialog" disabled={saveStatus==='saving'} onClick={()=>revertDialog.current.showModal()}>Revert changes</button>}
    {showSave && (basisNeedsCorrection || exclusionNeedsCorrection || problem?.field
      ? <button type="button" id="save-current-plan" onClick={fixValidationEntry} aria-describedby="plan-validation">Fix to save</button>
      : <button type="button" id="save-current-plan" onClick={()=>handleSaveScenario()} disabled={!canSave}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M4 3h13l4 4v14H3V3zM7 3v6h9V3M7 21v-8h10v8"/></svg>
      {saveLabel}
    </button>)}
  </div>;
  return (
    <div className={`planner-app min-h-screen${compact ? ' compact-layout' : ''}`} style={{ '--sidebar-width': `${sidebarSize.width}px` }}
      onBlurCapture={keepTypingLayout}>
      <button className="skip-planner print:hidden" onClick={()=>{
        workspaceRef.current?.focus({preventScroll:true});
        workspaceRef.current?.scrollIntoView({block:'start'});
      }}>Skip to current page</button>
      {/* Print-only report header */}
      <div className="hidden print:block px-6 py-4 border-b-2 border-slate-900 mb-4">
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Retirement Plan Report
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Tax-aware projection with Roth conversion strategy
            </p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <p>Generated: {new Date().toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}</p>
            <p>
              Retirement age {displayInputs.retirementAge} → Plan until age{" "}
              {displayInputs.planThroughAge}
            </p>
          </div>
        </div>
      </div>

      {/* Header */}
      {sourceDialog && <BudgetSourceDialog request={sourceDialog} {...{inputs,NumberInput,SocialSecurityTiming,WorkTiming}}
        onApply={finishSourceEdit} onCancel={()=>finishSourceEdit(null)}/>}
      <header className="planner-header print:hidden">
        <h1>Retirement Planner</h1>
        <PlannerSearch sections={menuSections} inputs={inputs} rows={results.yearlyData} onPick={openSearchResult}
          blocked={!!validationIssue || !s.calculationValid || missingBudget}
          currentPlan={working} previewName={previewing ? forecastNames[forecast] : null}/>
        <HelpMenu beginner={beginner} onView={changeView} onExplain={()=>explain()} onGlossary={openGlossary}
          onGo={openSearchResult} onAssistant={openAssistant} assistantOpen={chatOpen} onGuide={()=>openSearchResult({tool:'guide'})}/>
        {saveInHeader && saveControls}
        <div className="plan-selectors">
        <div className="forecast-toolbar">
          <button type="button" title="Compare forecasts" onClick={()=>navigate('forecast')}>Forecast</button>
          <label htmlFor="header-forecast">Forecast</label>
            <ForecastSelector id="header-forecast" value={forecast} onChange={switchForecast}/>
        </div>
        <div className="scenario-toolbar">
          <label className="active-plan-label" htmlFor="scenario-picker">Plan</label>
          <select id="scenario-picker" aria-label="Current plan" title={scenarioLabel} value={activeScenarioId ?? ''} onChange={event => handleSelectScenario(event.target.value)}>
            {(!hasSavedScenarios || !activeScenarioId) && <option value="">{scenarioLabel}</option>}
            {available.map(item => <option key={item.id} value={item.id}>{item.isBase ? 'Base · ' : ''}{item.name}</option>)}
          </select>
          <PlanMenu>
            <button onClick={()=>navigate('center')}>{PAGE_TITLES.center}</button>
            <button disabled={saveStatus==='saving'} onClick={async()=>{
              if (hasPendingEdits && !await confirmAction('Starting another plan will replace unsaved changes and forecast settings. Continue?')) return;
              setChangesOpen(false);
              setChatOpen(false);
              setEntry('new');
              window.scrollTo({top:0});
            }}>New blank plan</button>
            <button onClick={handleSaveAsScenario} disabled={!canCreate}>Save a copy</button>
            <button onClick={handleRenameScenario} disabled={!activeScenario}>Rename plan</button>
            <button onClick={showBackup}>Back up or restore everything</button>
            {canRestore && <button onClick={restoreBackup}>Recover previous save</button>}
            <button onClick={showPlanImport}>Import a plan</button>
            <button disabled={invalidForSave} onClick={exportPlan}>{planExport.label}</button>
            <button onClick={reset}>{samplePlanAction}</button>
            <button className="delete-plan" onClick={handleDeleteScenario} disabled={!activeScenario || activeScenario.isBase}>Delete plan</button>
          </PlanMenu>
        </div>
        </div>
      </header>
      <div className="planner-actions print:hidden">
        {!saveInHeader && saveControls}
        <ScrollCue/>
      </div>
      <dialog ref={revertDialog} className="workspace-dialog save-question" aria-labelledby="revert-title" aria-describedby="revert-detail">
        <h2 id="revert-title">Revert changes?</h2>
        <p id="revert-detail">
          {activeScenario ? <>You’ll return to the last saved figures for <strong>“{activeScenario.name}”</strong>.</>
            : isSample ? 'You’ll return to the original sample figures.' : 'You’ll return to the figures you started this plan with.'}
          {' '}You’ll lose all edits since then. Your saved plans won’t change.
          {(profiles || previewing) && ' This also resets your forecast settings.'}
        </p>
        <div className="dialog-actions">
          <button type="button" onClick={()=>revertDialog.current.close()}>Keep editing</button>
          <button type="button" className="save-now" onClick={revertChanges}>Revert changes</button>
        </div>
      </dialog>
      <SavePrompt saving={saveStatus==='saving'} invalid={invalidForSave} onExport={exportPlan} onFix={fixPlanEntry}
        issue={validationIssue || (incompleteEstate && 'Finish the entries in Estate & beneficiaries.')} {...{canSave,saveLabel,previewing}}
        pending={pendingPlan} onCancel={()=>setPendingPlan(null)} onDiscard={()=>loadScenario(pendingPlan,savedScenarios)}
        onSave={()=>handleSaveScenario(pendingPlan ? plans=>loadScenario(pendingPlan,plans) : undefined)}/>
      {tools}
      {hasSavedScenarios && <BackupReminder onOpen={showBackup}/>}
      {help?.kind==='glossary' && <FinancialGlossary initialTerm={help.term} onGo={openSearchResult} onClose={()=>setHelp(null)}/>}
      {help?.kind==='numbers' && <ExplainNumbers inputs={inputs} results={results} real={showRealDollars}
        activeTab={activeTab} initialTopic={help.topic} initialYear={help.year ?? (activeTab==='years' ? inspectedRow?.year : undefined)}
        mcResults={mcStale || mcRunning || simulationError || s.blocked || validationIssue ? null : mcResults}
        onGo={openSearchResult} onYear={inspectYear} onClose={()=>setHelp(null)}/>}
      {scenarioRequest && <ScenarioDialog fromSample={scenarioRequest.fromSample ?? isSample} request={scenarioRequest}
        error={saveProblem?.action==='export' && !invalidForSave ? <>{saveError} Choose Cancel, then Export this plan to keep a copy of your current settings.</> : saveError}
        onSubmit={submitScenarioName} onClose={() => setScenarioRequest(null)}>
        {scenarioRequest.copyFrom && <PlanCopyDetails request={scenarioRequest}/>}
        {scenarioRequest.kind==='delete' && (budgetPending || editingRates) && <p>This also discards your unapplied edits.</p>}
      </ScenarioDialog>}
      <div className="workspace-notices print:hidden">
      {saveStatus === 'copy' && <p role="status" className="copy-notice print:hidden">Copy saved. Your current plan is still open. <button onClick={()=>navigate('center')}>Manage plans →</button></p>}
      {draftMessage && !validationIssue && <p role="status" className="copy-notice print:hidden">{draftMessage}</p>}
      {isSample && activeTab==='settings' && <p className="copy-notice print:hidden"><span>This plan started with sample amounts. To start with empty balances and expenses, choose <strong>Plan actions → New blank plan</strong>.</span></p>}
      </div>
      <div className={compact ? 'workspace-alerts' : 'contents'}>
        {saveError && !scenarioRequest && <p role="alert" className="save-error">{saveError}{' '}
          {saveProblem?.action==='export' && !invalidForSave && <button type="button" className="underline" onClick={exportPlan}>{planExport.label} →</button>}
          {saveProblem?.action==='recover' && canRestore && <button type="button" className="underline" onClick={restoreBackup}>Recover previous save →</button>}
        </p>}
        {incompleteEstate && activeTab!=='estate' && <p role="alert" className="save-error">
          Finish your estate entries before saving. <button ref={estateReviewLink} className="underline" onClick={fixPlanEntry}>Review Estate &amp; beneficiaries →</button>
        </p>}
        {validationIssue && <p id="plan-validation" tabIndex={-1} role="alert" className="save-error">
          {basisNeedsCorrection ? 'The brokerage percentage must be between 0 and 100.' : validationIssue}{' '}
          {isDirty ? 'Keep this tab open until you correct the entry and save.' : 'Correct the entry before calculating or saving.'}{' '}
          {basisNeedsCorrection
            ? <button type="button" className="underline" onClick={fixBrokerageBasis}>Fix brokerage percentage →</button>
            : exclusionNeedsCorrection
            ? <button type="button" className="underline" onClick={fixInheritedExclusion}>Fix New York exclusion →</button>
            : (conflict || problem.field) && <button type="button" className="underline" onClick={fixValidationEntry}>
              {conflict?.label || 'Edit '+fieldLabel(problem.field)} →</button>}
        </p>}
      </div>

      {/* Load-from-text modal — reachable from the toolbar on any tab */}
      <SettingsImport
        open={showImport}
        onRestore={showRestore}
        onClose={() => setShowImport(false)}
        onApply={handleImportSettings}
      />

      <div className={`planner-workspace workspace-${activeTab}${sidebarSize.collapsed ? ' sidebar-collapsed' : ''}${showChanges ? ' has-changes' : ''}`}>
        <aside id="planner-sidebar" className="quick-sidebar print:hidden">
          <WorkspaceNav beginner={beginner} active={activeTab} onNavigate={navigate} reviews={reviewItems}
            page={settingsPage} onPage={openSettingsPage} onSection={openSection} location={{visit, reading:trail.reading}}
            changesOpen={showChanges} onChanges={toggleChanges} />
        </aside>
        <SidebarResize {...sidebarSize} />
        <div className="workspace-content" onClick={event=>{
          if(anchor && event.target.closest('[data-page-view] button')) setAnchor(null);
        }}>
          {jumpNote && <p role="status" className="help-note print:hidden">{jumpNote}</p>}
          {monthOrigin?.editorKey===editorKey && <div className="month-return print:hidden">
            <button type="button" className="metric-jump" onClick={()=>{
              if (!trail.back()) {
                setSelectedYear(monthOrigin.year);
                openCalendar('withdrawal',monthOrigin.month);
              }
            }}>← Return to {monthOrigin.label}</button>
            {monthOrigin.deferred && <span>You already have a draft here. Review it before applying any changes.</span>}
          </div>}
      {(activeTab==='settings' ? !compactSettings && settingsPage!=='spending' : ['compare','strategies'].includes(activeTab)) && spendingNotice}
      {previewing && <div className="preview-note forecast-note">
        <span><strong>{forecastNames[forecast]} preview</strong> · {editingRates
          ? 'Save a copy in the header or save from Compare forecasts to include your edited rates. For budgets and other alternatives, choose Apply rates in Compare forecasts first.'
          : activeTab === 'savedCompare' || activeTab === 'center'
          ? 'Saved plans use their own rates. The preview applies to the current plan only.'
          : 'Rate changes stay in this preview. Other edits affect the current plan.'}</span>
        <button className="print:hidden" onClick={()=>switchForecast('expected')}>Return to my expected forecast</button>
      </div>}
      {hasShock && <div className="preview-note shock-note">
        You’re testing a {fmtPct(displayInputs.retirementShockRate)} return in your first year of retirement. Market simulations use their own returns.
        <button className="print:hidden" onClick={()=>navigate('stress')}>Manage stress test</button>
      </div>}
      {compactSettings && workspaceHeading}
      <div className={`dashboard-overview${activeTab !== 'plan' ? ' is-secondary' : ''}`}>
        <div className="overview-heading">
          <div className="trail-heading">
            {activeTab==='plan' && trail.controls}
            <h2 ref={activeTab === 'plan' ? workspaceRef : undefined} tabIndex={-1}>{PAGE_TITLES.plan} <span className="summary-name">{scenarioLabel}</span></h2>
            {activeTab==='plan' && trail.location}
          </div>
          {phoneAnswer}
          {compact && activeTab==='plan' && pageNavigation}
          {dollarSwitch}
        </div>
        {activeTab==='plan' && <>{!compact && pageNavigation}{pageHelp}</>}
        {activeTab==='plan' && comparison?.changed && comparison.changes.length>0 &&
          <div className="pv-update print:hidden">
            <div role="status"><strong>{previewing?'Forecast preview':isDirty?'Unsaved edits':'Compared with your starting point'}</strong>
              {' · '}{comparison.changes[0].label} · {comparison.changes[0].summary ?? (comparison.changes[0].before+' → '+comparison.changes[0].after)}
              {comparison.changes.length>1 && ' and '+(comparison.changes.length-1)+' more'}
              {!noExpenses && !comparison.provisional && baseline.results.yearlyData[0]?.year===currentYear && comparison.ending!=null &&
                Number.isFinite(chartData.at(-1)?.Baseline) && baseline.inputs.mode===inputs.mode && (
                <p>Year-end portfolio value in {yearLabel(comparison.afterHorizon,results)} ({dollarBasis.toLowerCase()}) · Starting point {fmtMoneyFull(chartData.at(-1).Baseline)} → Now {fmtMoneyFull(endingValue)}</p>)}
            </div>
            <button onClick={toggleChanges}>{showChanges?'Close changes':'Review or undo edits'}</button>
            <button onClick={handleSaveAsScenario} disabled={!canCreate}>Save a copy</button>
          </div>}
        {activeTab==='plan' && <InheritanceWarning plan={displayInputs} onReview={()=>openSetting({
          owner:isCouple?'shared':'individual',fields:['inheritanceAmount'],
        })}/>}
        {showCharts && noExpenses && !phoneSummary && spendingPrompt}
        {showCharts && confirmedZeroSpending(displayInputs) && <div className="preview-note">
          <span>Everyday retirement costs are confirmed at $0. Other expenses still count.</span>
          <button onClick={reviewSpending}>Review everyday costs →</button>
        </div>}
        {showCharts && !noExpenses && <RetirementOutlook rows={chartData} shortfall={shortfall} summary={s} retirementAge={retirementDisplayAge} isCouple={isCouple} real={showRealDollars} hasShock={hasShock}
          missingBudget={missingBudget} onSpending={reviewSpending}
          explore={!printing && s.calculationValid}
          phoneSummary={phoneSummary} inputs={inputs} results={results} onSetting={openSetting} onGo={openSearchResult} onYear={inspectYear} onLoss={tryMarketLoss}
          onCompare={() => navigate('compare')}>
          {overviewMetrics}
        </RetirementOutlook>}
        {compact ? [projection, planSetup] : [planSetup, projection]}
        <div className="summary-review">
          {activeTab==='plan' && !validationIssue && !missingBudget && results.yearlyData.length>0 &&
            <RetirementBrief inputs={inputs} results={results} rows={chartData} shortfall={shortfall} real={showRealDollars}
              onGo={openSearchResult} onYear={inspectYear} onChanges={toggleChanges} changed={comparison?.changed && !showChanges}/>}
          {activeTab==='plan' && !missingBudget && <div className="dashboard-tests">
            <SpendingEstimate rows={results.yearlyData} search={spendingResult} summary={s} age={displayInputs.planThroughAge} hasShock={hasShock}
              preview={planningProps.eventPreview}
              detailed={displayInputs.lifestyleBudget?.enabled}
              onSpending={editCurrentBudget} onReview={() => navigate('history')} />
            <MarketOutlook result={mcResults} running={mcRunning} stale={mcStale} error={simulationError}
              onCompare={()=>navigate(review.items.length>1?'savedCompare':'compare')}
              blocked={!!validationIssue || s.blocked} missingBudget={missingBudget} flexible={displayInputs.flexibleSpending !== false}
              age={displayInputs.planThroughAge} onRisk={() => navigate('risk')} onReview={() => navigate('history')} />
          </div>}
        </div>
        {activeTab === 'plan' && !validationIssue && <ForecastStrip inputs={working} custom={profiles} real={showRealDollars}
          value={forecast} onOpen={()=>navigate('forecast')}/>}
      </div>
      {activeTab==='risk' && simulationError && <p role="alert" className="save-error">{simulationError}</p>}

      {!compactSettings && workspaceHeading}

        <div className={activeTab === 'settings' ? 'settings-view print:hidden' : 'settings-view hidden print:hidden'}>
        <BalanceContext.Provider value={{inputs,editorKey,onApply:applyWorkingEdit}}>
        <EditContext.Provider value={activeTab==='settings'?{rows:results.yearlyData,gap:shortfall.firstShortfallYear,valid:!validationIssue && s.calculationValid && Number.isFinite(endingValue),
          issue:validationIssue || reviewItems[0]?.hint || reviewItems[0]?.message,
          start:currentYear,end:chartData.at(-1)?.year,ending:endingValue,basis:dollarBasis.toLowerCase(),spending:!missingBudget}:null}>
        <SettingsWorkspace page={settingsPage} setPage={setSettingsPage} setSetupFooter={setSetupFooter} onBeforeReview={trail.remember} onPage={openSettingsPage}
          reviewTrigger={reviewTrigger} reviewPrompt={!compactSettings && reviewPrompt} guided={guided} inputs={inputs}
          active={activeTab === 'settings'} sectionRequest={settingsTarget} onSections={updateMenuSections} reviewRequest={reviewRequest} setReviewRequest={setReviewRequest}
          reviews={reviewItems} onYear={year => {setShowAllYears(false); setSelectedYear(year); navigate('years');}}>
          <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
            <SettingsPage id="basics"><Section title="Who this plan is for" {...householdSummary(inputs)}>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateMode("single")}
                  className={`rounded border px-3 py-2 text-xs font-semibold transition ${
                    !isCouple
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  Individual
                </button>
                <button
                  type="button"
                  onClick={() => updateMode("couple")}
                  className={`rounded border px-3 py-2 text-xs font-semibold transition ${
                    isCouple
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  Married Couple
                </button>
              </div>
              {!isCouple && (
                <div className="mt-3">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    How do you file your taxes?
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => update("filingStatus")("single")}
                      className={`rounded border px-3 py-2 text-xs font-semibold transition ${
                        inputs.filingStatus !== "mfj"
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      Single
                    </button>
                    <button
                      type="button"
                      onClick={() => update("filingStatus")("mfj")}
                      className={`rounded border px-3 py-2 text-xs font-semibold transition ${
                        inputs.filingStatus === "mfj"
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      Married (joint)
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                    {inputs.filingStatus === "mfj"
                      ? "We use the tax rates for married couples who file together. Choose this if you are married but only planning with your own accounts."
                      : "We use the federal, New York and Medicare rules for a single person."}
                  </p>
                  <p className="mt-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs leading-relaxed text-slate-600">
                    <span className="font-semibold">Recently widowed?</span>{" "}
                    You can usually file as married for the year your spouse died. If you have a dependent child, you may get the same rates for up to two more years. Choose “Married (joint)” for those years, then switch to “Single”. Ask your tax preparer which applies to you.
                  </p>
                </div>
              )}
            </Section></SettingsPage>
            <SettingsPage id="savings"><button type="button" className="pd-add" onClick={()=>navigate('debts')}>Review credit cards in {spendingSections.debts} →</button></SettingsPage>
            <SettingsPage id="taxes">
              <div className="rx-shortcut">
                <strong>Roth conversions</strong>
                <button type="button" className="primary-action" onClick={()=>openRoth('compare')}>Compare Roth options</button>
                <button type="button" className="metric-jump" onClick={()=>openRoth('edit')}>Edit yearly amounts</button>
              </div>
            </SettingsPage>
            <SettingsPage id="basics"><PlanStartYear inputs={inputs} update={isCouple ? key=>updateCouple('shared',key) : update} /></SettingsPage>
            <SettingsPage id="spending"><Spending editorKey={editorKey} planning={planningProps} {...{update,updateCouple}}
              onBudgetPending={setBudgetDraftStatus} saveAction={showSave ? saveLabel : null} onPropertyPending={setPropertyPending} onTest={()=>navigate('risk')}/></SettingsPage>
            {isCouple ? (
              <CoupleInputs
                couple={inputs.couple}
                onRoth={openRoth}
                updateCouple={updateCouple}
                onSetting={openSetting}
                penaltyImpact={cashStrategyImpact}
              />
            ) : (
              <>

            <SettingsPage id="taxes"><FinancialDetails values={inputs} onChange={update} onSetting={openSetting} /></SettingsPage>
            <SettingsPage id="basics"><Section title="Your ages" {...agesSummary(inputs)}>
              <NumberInput
                label={fieldLabel('currentAge')}
                value={inputs.currentAge}
                onChange={update("currentAge")}
              />
              <NumberInput
                label={fieldLabel('retirementAge')}
                value={inputs.retirementAge}
                onChange={update("retirementAge")}
                hint="The age you want to stop working full time. Already retired? Enter the age you retired."
              />
              <NumberInput
                label={fieldLabel('planThroughAge')}
                value={inputs.planThroughAge}
                onChange={update("planThroughAge")}
                hint="How long your money needs to last. Many people use 95 to be safe."
              />
            </Section></SettingsPage>

            <SettingsPage id="savings"><Section title={accountSections.balances.title}
              description={accountSections.balances.description} {...balancesSummary(inputs)}>
              <BalanceInstructions/>
              <BalanceInput field="balanceCash"
                label={fieldLabel('balanceCash')}
                value={inputs.balanceCash}
                onChange={update("balanceCash")}
                prefix="$"
                step={1000}
                hint={`Earns ${fmtPct(inputs.cashReturn)} interest a year. You can change this under “Growth and inflation”.`}
                info={TERM_HELP.hysa}
              />
              <BalanceInput field="balanceTaxable"
                label="Brokerage account (not a retirement account)"
                value={inputs.balanceTaxable}
                onChange={update("balanceTaxable")}
                prefix="$"
                step={1000}
              />
              <BrokerageBasis value={inputs.taxableBasisPct} onChange={update("taxableBasisPct")}/>
              <BalanceInput field="balance401k"
                label="Pre-tax 401(k) or similar workplace balance"
                value={inputs.balance401k}
                onChange={update("balance401k")}
                prefix="$"
                step={1000}
              />
              <BalanceInput field="balanceRoth401k" label="Roth workplace balance" hint="Enter only the Roth portion. Enter the pre-tax portion in the pre-tax field." prefix="$" step={1000}
                value={inputs.balanceRoth401k || 0} onChange={update("balanceRoth401k")}/>
              <BalanceInput field="balanceTradIra"
                label="Traditional IRA"
                value={inputs.balanceTradIra}
                onChange={update("balanceTradIra")}
                prefix="$"
                step={1000}
              />
              <BalanceInput field="balanceRoth"
                label="Roth IRA"
                value={inputs.balanceRoth}
                onChange={update("balanceRoth")}
                prefix="$"
                step={1000}
              />
              <NumberInput
                label="Total you have put into your Roth IRA"
                value={inputs.rothBasis || 0}
                onChange={update("rothBasis")}
                prefix="$"
                step={1000}
                hint="This is part of the Roth IRA balance above. Include only your contributions. Leave it blank if you’re unsure."
              />
              <BalanceInput field="balanceHsa"
                label={fieldLabel('balanceHsa')}
                value={inputs.balanceHsa}
                onChange={update("balanceHsa")}
                prefix="$"
                step={1000}
                info={TERM_HELP.hsa}
              />
            </Section></SettingsPage>

            <SettingsPage id="special"><InheritanceInputs plan={inputs} change={update} years={inputs.planThroughAge - inputs.currentAge}>
              {(inputs.balanceInherited>0 || restorePoint.balanceInherited>0 || inputs.accountList?.balanceInherited?.length>0) && <InheritanceEntry summary={<>
                <strong>{inputs.inheritedContractLabel || inputs.accountList?.balanceInherited?.[0]?.name || 'Account already in your plan'}</strong>
                <span><small>Starting balance</small>{fmtMoneyFull(inputs.balanceInherited)}</span>
              </>}>
              <p className="help-note">This opening balance follows your plan’s withdrawal order. You can use it for spending as well as required payments. Enter it only once.</p>
              {inputs.accountList?.balanceInherited?.[0] && <div className="help-note">
                {inputs.accountList.balanceInherited[0].name} · {inputs.accountList.balanceInherited[0].institution || 'No institution listed'}
                {Math.round(inputs.accountList.balanceInherited[0].amount*100)!==Math.round(inputs.balanceInherited*100) && <>
                  {' '}The older account list shows {fmtMoneyFull(inputs.accountList.balanceInherited[0].amount)}. Your plan uses the balance below.
                  <button type="button" onClick={()=>setInputs(prev=>({...prev,accountList:{...prev.accountList,
                    balanceInherited:[{...prev.accountList.balanceInherited[0],amount:Math.round(prev.balanceInherited*100)/100}]}}))}>Keep the plan balance</button>
                  <button type="button" onClick={()=>update('balanceInherited')(inputs.accountList.balanceInherited[0].amount)}>Use the listed balance</button>
                </>}
              </div>}
              <SelectInput label="Beneficiary arrangement"
                options={continuationChoices} value={inputs.inheritedContinuation ?? "unknown"}
                onChange={update("inheritedContinuation")}
                hint="Choose Beneficiary Continuation Option (BCO) if your contract says so. Enter fees and deadlines separately."/>
              <NumberInput
                label="Balance in the inherited account"
                value={inputs.balanceInherited || 0}
                onChange={value=>setInputs(prev=>{
                  const previous=prev.accountList?.balanceInherited?.[0];
                  if (!previous) return {...prev,balanceInherited:value};
                  const amount=Math.round(value*100)/100;
                  return {...prev,balanceInherited:amount,accountList:{...prev.accountList,balanceInherited:[{...previous,amount}]}};
                })}
                prefix="$"
                step={1000}
                hint="A retirement account or annuity you inherited and still hold as the person who inherited it. If you don’t have one, leave this at $0."
                info={TERM_HELP.bco}
              />
              {((inputs.balanceInherited || 0) > 0 || inputs.inheritedContinuation === "bco") && (
                <>
                  <SelectInput
                    label="Type of account"
                    value={inputs.inheritedPlanType || "qualifiedOther"}
                    onChange={(val) =>
                      setInputs((prev) =>
                        normalizeInputs({
                          ...prev,
                          inheritedPlanType: val,
                          inheritedTaxType:
                            val === "nonqualifiedAnnuity"
                              ? "nonqualified"
                              : "qualified",
                        }),
                      )
                    }
                    options={[
                      {
                        value: "403bTsa",
                        label: "403(b), such as a public school plan",
                      },
                      { value: "ira", label: "Inherited IRA" },
                      {
                        value: "qualifiedOther",
                        label: "Another workplace retirement plan",
                      },
                      {
                        value: "nonqualifiedAnnuity",
                        label: "Annuity bought with after-tax money",
                      },
                    ]}
                    hint={
                      (inputs.inheritedPlanType || "qualifiedOther") ===
                      "nonqualifiedAnnuity"
                        ? "The growth comes out first and is taxed as income. After that, the money the owner paid in comes out tax-free."
                        : "You pay income tax on every withdrawal, but never the 10% early-withdrawal penalty."
                    }
                  />
                  <TextInput
                    label="Account or contract name (optional)"
                    value={inputs.inheritedContractLabel || ""}
                    onChange={update("inheritedContractLabel")}
                    hint={
                      'Use a name you recognize from your statement. The Roth comparison shows it when this account helps pay expenses.'
                    }
                  />
                  {(inputs.inheritedPlanType || "qualifiedOther") ===
                    "nonqualifiedAnnuity" && (
                    <NumberInput
                      label="Money the owner paid in after tax"
                      value={inputs.inheritedBasis || 0}
                      onChange={update("inheritedBasis")}
                      prefix="$"
                      step={1000}
                      hint="Find this on the annuity statement. This part comes back to you tax-free."
                    />
                  )}
                  <SelectInput
                    label="How the money must be paid out"
                    value={inputs.inheritedPayoutRule || "lifeExpectancy"}
                    onChange={update("inheritedPayoutRule")}
                    options={[
                      {
                        value: "lifeExpectancy",
                        label:
                          "A payment every year, based on your life expectancy",
                      },
                      { value: "tenYear", label: "Empty the account within 10 years" },
                    ]}
                    hint={
                      (inputs.inheritedPayoutRule || "lifeExpectancy") ===
                      "tenYear"
                        ? `You must take everything out by December 31, ${(inputs.inheritedDeathYear || PROJECTION_START_YEAR) + 10}. Your contract may set an earlier date, but not a later one.`
                        : "Allowed for a husband or wife and a few others, such as someone with a disability. Most other people must use the 10-year rule. Your contract may still set a final date."
                    }
                  />
                  <label className="help-note" data-search-key="inheritedEligibleBeneficiary">
                    {inputs.inheritedRelationship==='spouse'?
                      <><input type="checkbox" checked={!!inputs.inheritedSpouseUniform} onChange={e=>update('inheritedSpouseUniform')(e.target.checked)}/> My plan allows the longer payment schedule for a surviving spouse (Uniform Lifetime Table).</>:
                      <><input type="checkbox" checked={!!inputs.inheritedEligibleBeneficiary} onChange={e=>update('inheritedEligibleBeneficiary')(e.target.checked)}/> I confirmed I can take yearly lifetime payments from this account.</>}
                  </label>
                  <SelectInput
                    label="Your relationship to the person who died"
                    value={inputs.inheritedRelationship || "spouse"}
                    onChange={update("inheritedRelationship")}
                    options={[
                      { value: "spouse", label: "Husband or wife" },
                      { value: "nonSpouse", label: "Someone else" },
                    ]}
                    hint="A husband or wife may be able to wait longer before payments must start."
                  />
                  <NumberInput
                    label="Year they died"
                    value={inputs.inheritedDeathYear || PROJECTION_START_YEAR}
                    onChange={update("inheritedDeathYear")}
                    hint="Payment deadlines are counted from this year."
                  />
                  <NumberInput
                    label="Year they were born"
                    value={inputs.inheritedDeceasedBirthYear || 1965}
                    onChange={update("inheritedDeceasedBirthYear")}
                    hint="Use the exact birth year. Being off by one can change a deadline by a year."
                  />
                  <SelectInput
                    label="Had they reached the age for required withdrawals?"
                    value={inputs.inheritedOwnerRmdStatus || "auto"}
                    onChange={update("inheritedOwnerRmdStatus")}
                    options={[
                      { value: "auto", label: "Work it out from the years above" },
                      {
                        value: "beforeRbd",
                        label: "No, they died before that",
                      },
                      {
                        value: "onOrAfterRbd",
                        label: "Yes, they had reached it",
                      },
                    ]}
                    hint="This decides whether you must take money out every year, and when payments start. Not sure? Use the first choice, or ask the company that holds the account."
                  />
                  <SelectInput
                    label="Does the company charge a fee to withdraw?"
                    value={
                      inputs.inheritedWithdrawalChargePolicy || "unknown"
                    }
                    onChange={update("inheritedWithdrawalChargePolicy")}
                    options={[
                      {
                        value: "bcoNoCharge",
                        label: "No, my contract says there is no fee",
                      },
                      {
                        value: "standardContract",
                        label: "Yes, the usual fees apply (not counted in this plan)",
                      },
                      { value: "unknown", label: "Not sure" },
                    ]}
                    hint={
                      (inputs.inheritedWithdrawalChargePolicy || "unknown") ===
                      "bcoNoCharge"
                        ? "The plan counts no withdrawal fee."
                        : "The plan counts no fee, but your contract may still charge one. Ask the insurance company."
                    }
                  />
                  {(inputs.inheritedWithdrawalChargePolicy || "unknown") !==
                    "bcoNoCharge" && (
                    <div className="mb-3 p-2 bg-amber-50 border border-amber-300 rounded text-xs text-amber-900">
                      ⚠ Withdrawal fees are{" "}
                      <span className="font-semibold">not counted</span>. Your
                      real costs could be higher than this plan shows.
                    </div>
                  )}
                  <NumberInput
                    label="Smallest withdrawal the contract allows"
                    value={inputs.inheritedPartialWithdrawalMinimum || 0}
                    onChange={update("inheritedPartialWithdrawalMinimum")}
                    prefix="$"
                    step={50}
                    hint="Leave this at $0 if there is no minimum. It does not change the withdrawals the law requires."
                  />
                  <SelectInput
                    label="Does the contract set a final date to empty the account?"
                    value={
                      inputs.inheritedContractFinalDistributionMode || "none"
                    }
                    onChange={update("inheritedContractFinalDistributionMode")}
                    options={[
                      {
                        value: "none",
                        label: "No",
                      },
                      {
                        value: "ownerAge",
                        label: "Yes, based on the age the owner would have been",
                      },
                      { value: "explicitYear", label: "Yes, a certain year" },
                    ]}
                    hint="Some contracts make you take everything out by a set date. Check your paperwork. This can’t give you more time than the law allows."
                  />
                  {(inputs.inheritedContractFinalDistributionMode || "none") ===
                    "ownerAge" && (
                    <NumberInput
                      label="Age the contract uses for the final date"
                      value={
                        inputs.inheritedContractFinalDistributionAge || 72
                      }
                      onChange={update("inheritedContractFinalDistributionAge")}
                      hint="Use the age in your contract. We add it to the owner’s birth year to get the final year."
                    />
                  )}
                  {(inputs.inheritedContractFinalDistributionMode || "none") ===
                    "explicitYear" && (
                    <NumberInput
                      label="Year the account must be empty"
                      value={
                        inputs.inheritedContractFinalDistributionYear || 0
                      }
                      onChange={update("inheritedContractFinalDistributionYear")}
                      hint="The year your contract says everything must be taken out."
                    />
                  )}
                  <TextInput
                    label="Where you found these rules (optional)"
                    value={inputs.inheritedContractSourceNote || ""}
                    onChange={update("inheritedContractSourceNote")}
                    hint={
                      'A note for yourself. It does not change your plan.'
                    }
                  />
                  {(() => {
                    const deadlines = resolveInheritedFinalDistributionYear({
                      payoutRule:
                        inputs.inheritedPayoutRule || "lifeExpectancy",
                      deathYear:
                        inputs.inheritedDeathYear || PROJECTION_START_YEAR,
                      deceasedBirthYear:
                        inputs.inheritedDeceasedBirthYear || 1965,
                      contractMode:
                        inputs.inheritedContractFinalDistributionMode ||
                        "none",
                      contractAge:
                        inputs.inheritedContractFinalDistributionAge || 72,
                      contractYear:
                        inputs.inheritedContractFinalDistributionYear || 0,
                    });
                    const horizonEndYear =
                      (inputs.projectionStartYear ?? PROJECTION_START_YEAR) +
                      ((inputs.planThroughAge || 0) -
                        (inputs.currentAge || 0));
                    const horizonReaches =
                      deadlines.effectiveDeadline == null ||
                      horizonEndYear >= deadlines.effectiveDeadline;
                    const contractEarlierThanFederal =
                      deadlines.federalDeadline != null &&
                      deadlines.contractDeadline != null &&
                      deadlines.contractDeadline < deadlines.federalDeadline;
                    return (
                      <div className="mb-3 p-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700 space-y-1">
                        <div className="font-semibold text-slate-800">
                          When the account must be empty </div>
                        <div>
                          Date set by your contract:{" "}
                          <span className="font-semibold">
                            {deadlines.contractDeadline ? yearLabel(deadlines.contractDeadline,inputs) : 'none'}
                          </span>
                        </div>
                        <div>
                          Date set by the 10-year rule:{" "}
                          <span className="font-semibold">
                            {deadlines.federalDeadline ? yearLabel(deadlines.federalDeadline,inputs) :
                              "does not apply"}
                          </span>
                        </div>
                        <div>
                          Date used in your plan:{" "}
                          <span className="font-semibold">
                            {deadlines.effectiveDeadline ? yearLabel(deadlines.effectiveDeadline,inputs) :
                              "none, yearly payments continue"}
                          </span>
                        </div>
                        {deadlines.effectiveDeadline != null && (
                          <div>
                            Your plan runs to {yearInText(horizonEndYear,inputs)}.
                          </div>
                        )}
                        {contractEarlierThanFederal && (
                          <div className="text-amber-800">
                            ⚠ Your contract’s date ({yearLabel(deadlines.contractDeadline,inputs)}) comes before the 10-year date ({yearLabel(deadlines.federalDeadline,inputs)}), so your plan uses the contract’s date.
                          </div>
                        )}
                        {!horizonReaches && (
                          <div className="text-amber-800">
                            ⚠ Your plan ends before the account must be empty. Raise “Plan until age” to see the effect.
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded px-2 py-1.5 mb-2">
                    Fund and account fees are not counted for this account.
                  </p>
                  <p className="text-xs text-amber-900 bg-amber-50 border border-amber-300 rounded px-2 py-1.5 mb-2">
                    ⚠ These rules are easy to get wrong. Ask the company that holds the account to confirm your payment rule, any final date, and any fees.
                  </p>
                  <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2 py-1.5">
                    ✓ You never pay the{" "}
                    <span className="font-semibold">
                      10% early-withdrawal penalty
                    </span>{" "}
                    on this account, at any age. You still owe income tax on
                    the taxable part. If a husband or wife moves the account
                    into their own name, different rules apply, and this plan
                    does not cover them.
                  </p>
                </>
              )}
              </InheritanceEntry>}
            </InheritanceInputs></SettingsPage>

            <SettingsPage id="savings"><Section title={accountSections.reserve.title}
              description={accountSections.reserve.description} {...reserveSummary(inputs)}>
              <CashStrategyInputs
                values={inputs}
                onChange={update}
                earlyRetirement={inputs.retirementAge < 59.5}
                penaltyImpact={cashStrategyImpact}
              />
            </Section></SettingsPage>

            <SettingsPage id="basics"><Section title="Growth and inflation" {...growthSummary(inputs)}>
              <PctInput
                label="Growth per year before you retire"
                value={inputs.preReturn}
                onChange={update("preReturn")}
                hint="The full growth rate. Do not subtract inflation."
              />
              <PctInput
                label="Growth per year after you retire"
                value={inputs.postReturn}
                onChange={update("postReturn")}
              />
              <PctInput
                label={fieldLabel('cashReturn')}
                value={inputs.cashReturn}
                onChange={update("cashReturn")}
                hint="Used for your cash every year of the plan."
                info={TERM_HELP.hysa}
              />
              <PctInput
                label="How fast prices rise each year (inflation)"
                value={inputs.inflation}
                onChange={update("inflation")}
              />
              <SocialSecurityGrowth plan={inputs} update={update} />
            </Section></SettingsPage>

            <SettingsPage id="special"><Section title="Market ups and downs" {...marketSummary(inputs)}>
              <PctInput
                label="How much your investments swing in a year"
                value={inputs.portfolioVolatility}
                onChange={update("portfolioVolatility")}
                hint="A higher number means bigger ups and downs. This is used only in “Simulate different markets”."
              />
              <PctInput
                label="Brokerage growth lost to taxes each year"
                value={inputs.taxableAnnualTaxDrag}
                onChange={update("taxableAnnualTaxDrag")}
                hint="Estimate the cost of taxes on trades inside your funds. We calculate tax on interest, regular dividends and withdrawals separately."
              />
              <div className="mb-3 mt-2 p-2 bg-slate-50 rounded border border-slate-200">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inputs.flexibleSpending !== false}
                    onChange={(e) =>
                      update("flexibleSpending")(e.target.checked)
                    }
                    className="mt-0.5"
                  />
                  <div>
                    <div className="text-xs font-medium text-slate-700">
                      <TermLabel info={TERM_HELP.flexibleSpending}>
                        Spend less after a bad year </TermLabel>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Cut everyday spending for one year after your portfolio value drops a lot. “Simulate different markets” shows your plan with and without this.
                    </div>
                  </div>
                </label>
              </div>
            </Section></SettingsPage>

            <SettingsPage id="savings"><Section title={accountSections.workplace.title}
              description={accountSections.workplace.description} {...workplaceSummary(inputs)}>
              <NumberInput
                label={fieldLabel('contrib401k')}
                value={inputs.contrib401k}
                onChange={update("contrib401k")}
                prefix="$"
                step={500}
                hint={`The most you can put in for ${yearInText(inputs.projectionStartYear ?? PROJECTION_START_YEAR,inputs)} is ${fmtMoneyFull(currentContributionLimits.k401Employee)}.`}
              />
              <NumberInput
                label={fieldLabel('contribMatch')}
                value={inputs.contribMatch}
                onChange={update("contribMatch")}
                prefix="$"
                step={500}
                hint={`You and your employer together can put in up to ${fmtMoneyFull(currentContributionLimits.k401Total)}.`}
              />
              <NumberInput
                label={fieldLabel('contribHsa')}
                value={inputs.contribHsa}
                onChange={update("contribHsa")}
                prefix="$"
                step={500}
                note={!['family','self'].includes(inputs.hsaCoverage)}
                hint={['family','self'].includes(inputs.hsaCoverage) ? `The most you can put in for a full year is ${fmtMoneyFull(currentContributionLimits.hsa)}.` : 'Not counted yet. Choose your HSA coverage under “Tax and account details”.'}
                info={TERM_HELP.hsa}
              />
            </Section></SettingsPage>


            <SettingsPage id="income"><Section title="Income" section="income" {...incomeSummary(inputs)}>
              <WorkTiming person={inputs} change={update} />
              <div data-review-owner="individual"><div data-review-field="salaryIncome">
              <NumberInput
                label="Yearly salary before tax"
                nullable
                value={inputs.salaryConfirmed || inputs.salaryIncome > 0 ? inputs.salaryIncome : null}
                onChange={update("salaryIncome")}
                prefix="$"
                step={1000}
                hint="Not sure? Leave it blank. Enter 0 if you have no salary."
              />
              </div></div>
              <NumberInput
                label="Part-time pay per year after you retire"
                value={inputs.partTimeIncome}
                onChange={update("partTimeIncome")}
                prefix="$"
                step={1000}
              />
              <NumberInput
                label="Years of part-time work"
                value={inputs.partTimeYears}
                onChange={update("partTimeYears")}
                hint="Counted from the month you retire."
              />
              <NumberInput
                label="Yearly Social Security at full retirement age"
                value={inputs.ssIncome}
                onChange={update("ssIncome")}
                prefix="$"
                step={1000}
                hint="Find this on your statement at ssa.gov. We adjust it for the age you choose to start."
                info={TERM_HELP.fra}
              />
              <SocialSecurityTiming person={inputs} start={inputs.projectionStartYear} onChange={update("ssAge")} />
            </Section></SettingsPage>

            <SettingsPage id="income"><Section
              title="Pension (if you have one)"
              {...pensionSummary(inputs)}
            >
              <div className="mb-3 text-xs text-slate-500 leading-relaxed">
                A pension is a set payment for life from an employer, such as a school, fire department, the military or a company. If you don’t have one, leave this at $0.
              </div>
              <NumberInput
                label="Pension per year"
                value={inputs.pensionIncome}
                onChange={(val) => {
                  // When pension is first activated (transitioning from 0 → >0),
                  // default Pension Start Age to the user's retirement age to avoid
                  // the silent failure of pension starting years after retirement.
                  if (val > 0 && (!inputs.pensionIncome || inputs.pensionIncome === 0)) {
                    setInputs((prev) => ({
                      ...prev,
                      pensionIncome: val,
                      pensionStartAge: prev.retirementAge,
                    }));
                  } else {
                    update("pensionIncome")(val);
                  }
                }}
                prefix="$"
                step={1000}
                hint="Use today’s prices. We raise it for inflation until payments start, then use the yearly increase below."
              />
              {inputs.pensionIncome > 0 && (
                <>
                  <NumberInput
                    label="Age your pension starts"
                    value={inputs.pensionStartAge}
                    onChange={update("pensionStartAge")}
                    
                  />
                  {inputs.pensionStartAge > inputs.retirementAge && (
                    <div className="mb-3 p-2 bg-amber-50 border border-amber-300 rounded text-xs text-amber-900">
                    <strong>Check your pension date.</strong> You plan to retire at {inputs.retirementAge} and start your pension at {inputs.pensionStartAge}. That leaves {inputs.pensionStartAge - inputs.retirementAge} {inputs.pensionStartAge - inputs.retirementAge === 1 ? 'year' : 'years'} to cover another way. If your pension starts when you retire, enter {inputs.retirementAge}.
                    </div>
                  )}
                  <PctInput
                    label="Yearly pension increase"
                    value={inputs.pensionCola}
                    onChange={update("pensionCola")}
                    hint="How much your payment goes up each year. Enter 0 if it never goes up."
                  />
                  <div className="mb-3 mt-2 p-2 bg-slate-50 rounded border border-slate-200">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={inputs.pensionNyExempt !== false}
                        onChange={(e) =>
                          update("pensionNyExempt")(e.target.checked)
                        }
                        className="mt-0.5"
                      />
                      <div>
                        <div className="text-xs font-medium text-slate-700">
                          New York does not tax this pension </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Tick this for New York teacher, federal and military pensions. Untick it for a private pension, where only the first $20,000 a year is tax-free from age 59½.
                        </div>
                      </div>
                    </label>
                  </div>
                </>
              )}
            </Section></SettingsPage>

            <SettingsPage id="taxes"><Section title={rothSettingsTitle} {...rothSummary(inputs)}>
              <RothOptimizer inputs={inputs} apply={update("rothSchedule")} onRoth={openRoth}>
              <NumberInput
                label="Each year from retirement through age 59"
                value={inputs.conversionBridge}
                onChange={update("conversionBridge")}
                prefix="$"
                step={5000}
                hint="Skip this if you retire at 60 or later."
              />
              <NumberInput
                label="Each year from age 60 to 64"
                value={inputs.conversionMid}
                onChange={update("conversionMid")}
                prefix="$"
                step={5000}
              />
              <NumberInput
                label="Each year from 65 until Social Security starts"
                value={inputs.conversionFinal}
                onChange={update("conversionFinal")}
                prefix="$"
                step={5000}
                hint="These moves stop once Social Security starts."
              />
              </RothOptimizer>
            </Section></SettingsPage>

            <SettingsPage id="taxes"><Section title="Advanced tax settings" section="required" {...advancedTaxSummary(inputs)}>
              <NumberInput
                label="Age required withdrawals start (RMD)" searchKey="rmdStartAge"
                value={inputs.rmdStartAge || results.summary.rmdStartAge}
                onChange={update("rmdStartAge")}
                hint={`${inputs.rmdOverride ? 'You changed this. ' : ''}The age set by law for you is ${defaultRmdStartAge(inputs.currentAge,inputs.projectionStartYear ?? PROJECTION_START_YEAR)}.`}
              />
              {inputs.rmdOverride && <button type="button" onClick={() => update('rmdStartAge')(null)}>Use the age set by law</button>}
              <NumberInput
                label="People on your tax return"
                value={inputs.householdSize}
                onChange={update("householdSize")}
                hint="Count yourself, your spouse and anyone you claim. We use this to estimate help with health insurance."
              />
              {inputs.filingStatus==='mfj' && inputs.householdSize<2 && <p role="status" className="text-sm text-amber-800">You file as married, so this should be at least 2. Count your spouse and anyone you claim.</p>}
              {inputs.retirementAge < 59.5 && (
                <div className="mb-3 mt-2 p-2 bg-slate-50 rounded border border-slate-200">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inputs.useSepp === true}
                      onChange={(e) => update("useSepp")(e.target.checked)}
                      className="mt-0.5"
                    />
                    <div>
                      <div className="text-xs font-medium text-slate-700">
                        Take fixed early payments from a retirement account (SEPP)
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        You take the same amount from your 401(k) or IRA every year for 5 years or until 59½, whichever is longer. There is no 10% penalty on those payments. If you break the schedule, you owe the penalties you avoided, so check with a tax professional first.
                      </div>
                    </div>
                  </label>
                  {inputs.useSepp && (
                    <div className="mt-2">
                      <PctInput
                        label="Interest rate used for the payments"
                        value={inputs.seppRate ?? 0.05}
                        onChange={update("seppRate")}
                        hint="You can use up to 5%, or a higher federal limit (120% of the mid-term rate) if you confirm it under “Additional contributions and account rules”."
                      />
                    </div>
                  )}
                </div>
              )}
              <div className="mt-2 text-xs text-slate-500 leading-relaxed">
                <TermLabel info={TERM_HELP.irmaa}>Medicare surcharges (IRMAA)</TermLabel> depend on your{" "} <TermLabel info={TERM_HELP.magi}>income</TermLabel> from two years earlier. If the plan doesn’t have that income yet, it uses the same year’s income, so treat those years as rough estimates.
              </div>
            </Section></SettingsPage>
              </>
            )}
            <SettingsPage id="savings"><AccountRules rows={results.yearlyData} inputs={inputs} onChange={applyWorkingEdit} /></SettingsPage>
            <SettingsPage id="special"><RiskRules inputs={inputs} onChange={applyWorkingEdit} /></SettingsPage>
          </div>

          {/* Utilities: privacy note + self-test runner. Scenario switching
              moved to the always-visible header bar. */}
          <SettingsPage id="special"><details data-settings-title="Privacy and calculator test" className="mt-4">
            <SectionRow title="Privacy and calculator test"/>
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs text-slate-500 leading-relaxed">
                Your saved plans stay in this browser, with one backup. If you use Ask AI, your question and parts of your plan are sent to our chat service and OpenAI. Don’t include private details.
              </p>
              <button
                onClick={() => setDiagnostics(runSelfTests())}
                className="shrink-0 text-xs bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 rounded border border-slate-300 transition"
                title="Checks that the planner’s math works as expected"
              >
                Test the calculator
              </button>
            </div>
            {diagnostics && (
              <div className="mt-3 bg-white border border-slate-200 rounded p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs font-semibold text-slate-800">
                    Self-Test Results:{" "}
                    <span
                      className={
                        diagnostics.failed === 0
                          ? "text-emerald-700"
                          : "text-rose-700"
                      }
                    >
                      {diagnostics.passed}/{diagnostics.total} passed
                    </span>
                  </div>
                  <button
                    onClick={() => setDiagnostics(null)}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    ✕ Close
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  <table className="w-full text-[12px]">
                    <thead className="bg-slate-50 sticky top-0">
                      <tr>
                        <th className="px-2 py-1 text-left font-medium text-slate-600">
                          Test
                        </th>
                        <th className="px-2 py-1 text-right font-medium text-slate-600">
                          Expected
                        </th>
                        <th className="px-2 py-1 text-right font-medium text-slate-600">
                          Actual
                        </th>
                        <th className="px-2 py-1 text-center font-medium text-slate-600">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {diagnostics.results.map((r, i) => (
                        <tr
                          key={i}
                          className={
                            r.passed
                              ? "border-b border-slate-100"
                              : "border-b border-rose-200 bg-rose-50"
                          }
                        >
                          <td className="px-2 py-1 text-slate-700">{r.name}</td>
                          <td className="px-2 py-1 text-right text-slate-600 font-mono">
                            {r.expected}
                          </td>
                          <td className="px-2 py-1 text-right text-slate-600 font-mono">
                            {r.actual}
                          </td>
                          <td className="px-2 py-1 text-center">
                            {r.passed ? (
                              <span className="text-emerald-600 font-bold">
                                ✓
                              </span>
                            ) : (
                              <span className="text-rose-600 font-bold">
                                ✗
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </details></SettingsPage>
        </SettingsWorkspace>
        </EditContext.Provider>
        </BalanceContext.Provider>
        </div>

        {/* Results area */}
        <main className="workspace-main min-w-0 space-y-6 print:space-y-3">
          {showPortfolio && !validationIssue && (!s.calculationValid || !inspectedRow
            ? <ProjectionBlocker inputs={inputs} results={results} onGo={openSearchResult} onSetting={openSetting} onYear={inspectYear}>
                Review your plan to see projected account balances.
              </ProjectionBlocker>
            : <div className="dashboard-charts">
          <div className="portfolio-chart bg-white rounded-lg border border-slate-200 p-5 print:border-slate-300 print-avoid-break">
            <div className="chart-heading">
              <h2 className="hidden print:block text-lg font-bold text-slate-900">
                Portfolio over time
              </h2><p className="metric-basis">{dollarBasis} · End-of-year balances</p>
              <details className="chart-explainer"><summary>Where does the money go?</summary><p className="text-xs text-slate-500 mt-0.5">
                Follow each account as you save and then start taking money out.
                {isCouple && ' This chart adds your accounts together. Year by year shows each person’s share.'}
                {' '}If a required withdrawal is more than you need, your settings decide whether the extra money goes to cash or your brokerage account.
                {comparison?.changed && ' The dashed comparison line shows your earlier plan for the years both versions cover.'}
              </p></details>
            </div>
            <div className="account-plot">
              <MilestoneChart className="account-graph" rows={chartData} year={inspectedRow.year} onSelect={setSelectedYear}
                label="Portfolio over time" data={chartData} events={portfolioMarkers} onClick={selectChartPoint} printing={printing}>
                    <CartesianGrid vertical={false} stroke="var(--line-soft)" />
                    {comparison?.changed && <Line type="monotone" dataKey="Baseline" name="Before your changes" stroke="var(--chart-comparison)" strokeWidth={2} strokeDasharray="4 4" dot={false} connectNulls={false} isAnimationActive={false} />}
                    <XAxis
                      dataKey="year" axisLine={false} tickLine={false}
                      ticks={chartYears(chartData)} tick={<YearAgeAxisTick rows={chartData}/>}
                      height={44} interval="preserveStartEnd" minTickGap={22}
                    />
                    <YAxis axisLine={false} tickLine={false} width={72}
                      tickFormatter={chartDollars(chartData,comparison?.changed?['Annual Spending','Baseline']:['Annual Spending'],balances.map(a=>a.key))}
                      tick={{ fontSize: 14, fill: "var(--ink-muted)" }}
                    />
                    <Tooltip isAnimationActive={false}
                      content={(props) => (
                        <CashFlowTooltip {...props} isCouple={isCouple} basis={dollarBasis} />
                      )}
                    />
                    {balances.map(({key,color,name})=>
                      <Area key={key} type="linear" dataKey={key} stackId="1" name={name}
                        stroke={color} fill={color} fillOpacity={1} isAnimationActive={false}/>)}
                    <Line
                      type="monotone"
                      dataKey="Annual Spending"
                      isAnimationActive={false}
                      stroke="var(--chart-need)"
                      strokeWidth={3}
                      strokeDasharray="6 4"
                      dot={false}
                      connectNulls={false}
                    />
                    {selectedPortfolio && <ReferenceLine x={selectedPortfolio.year} isFront
                      className="selected-year-line" stroke="var(--marker)" strokeWidth={2.5}/>}
              </MilestoneChart>
              <MilestoneLabels rows={chartData} events={portfolioMarkers} onSelect={inspectYear}/>
              <SelectedAccounts rows={chartData} row={selectedPortfolio} year={inspectedRow.year} onSelect={setSelectedYear}
                accounts={balances} compare={comparison?.changed}/>
            </div>
            <div className="chart-events">
              <SaleNotice sale={homeSale} onSelect={inspectYear}/>
              <InheritanceNotice deposit={portfolioDeposits} onSelect={inspectYear}/>
            </div>
          </div>
          </div>)}

          <div className={activeTab === 'plan' || activeTab === 'years' ? 'plan-report space-y-6' : 'plan-report hidden print:block'}>
          <div className="dashboard-charts space-y-6">
          <ExploreDetails onNavigate={navigate} reviews={reviewItems} />
          {/* Annual cash flow chart */}
          <div className="annual-flow-chart space-y-6">
          <div className="bg-white print-avoid-break">
            <div className="chart-heading">
              <h2 className="text-lg font-bold text-slate-900">
                Annual Cash Flow (Retirement Years)
              </h2>
              <p>
                Where each year's spending and tax are funded from, split by
                income source and account withdrawal. {dollarBasis}.
                {isCouple
                  ? " The ledger below separates spendable cash from account-to-account Roth transfers."
                  : ""}
                {" Select a year below or click a bar to see why those accounts were used."}
                {(flowSale || flowDeposits.length>0) && " The bars show income and account withdrawals. Deposits appear separately so you can see when they arrive."}
              </p>
            </div>
            {showCharts && inspectedRow && <div className="account-plot">
              <MilestoneChart className="account-graph" rows={chartData} year={inspectedRow.year} onSelect={setSelectedYear}
                label="Annual Cash Flow (Retirement Years)" data={flowData} events={flowMarkers} bar onClick={selectChartPoint} printing={printing}>
                    <CartesianGrid vertical={false} stroke="var(--line-soft)" />
                    {selectedFlow && <ReferenceArea x1={selectedFlow.year} x2={selectedFlow.year}
                      fill="var(--marker)" fillOpacity={0.16} pointerEvents="none"/>}
                    <XAxis
                      dataKey="year" axisLine={false} tickLine={false}
                      ticks={chartYears(flowData)} tick={<YearAgeAxisTick rows={flowData}/>}
                      height={44} interval="preserveStartEnd" minTickGap={22}
                    />
                    <YAxis axisLine={false} tickLine={false} width={72}
                      tickFormatter={chartDollars(flowData,[NEED_KEY],[...income,...withdrawals].map(a=>a.key).concat(GAP_LABEL))}
                      tick={{ fontSize: 14, fill: "var(--ink-muted)" }}
                    />
                    <Tooltip isAnimationActive={false}
                      content={(props) => (
                        <CashFlowTooltip
                          {...props}
                          basis={dollarBasis}
                          isCouple={isCouple}
                          showNeedBreakdown
                        />
                      )}
                    />
                    {[...income,...withdrawals].map(({key,color,name})=>
                      <Bar key={key} dataKey={key} stackId="sources" fill={color} name={name ?? key} isAnimationActive={false}/>)}
                    <defs>
                      <pattern id="gap-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <rect width="6" height="6" fill="var(--negative-bg)" />
                        <rect width="2" height="6" fill="var(--negative)" />
                      </pattern>
                    </defs>
                    <Bar dataKey={GAP_LABEL} stackId="sources" fill="url(#gap-hatch)" isAnimationActive={false}/>
                    <Line
                      type="linear"
                      dataKey={NEED_KEY}
                      isAnimationActive={false}
                      stroke="var(--chart-need)"
                      strokeWidth={3}
                      dot={false}
                    />
                    {selectedFlow && <ReferenceLine x={selectedFlow.year} isFront
                      className="selected-year-line" stroke="var(--marker)" strokeWidth={1.5}/>}
              </MilestoneChart>
              <MilestoneLabels rows={flowData} events={flowMarkers} onSelect={inspectYear}/>
              <SelectedAccounts rows={chartData} row={selectedFlow} year={inspectedRow.year} onSelect={setSelectedYear}
                cashFlow accounts={withdrawals} income={income} gap={flowData.some(row=>row[GAP_LABEL]>0)}/>
            </div>}
            <div className="chart-events">
              <SaleNotice sale={flowSale?.homeSale} onSelect={inspectYear}/>
              <InheritanceNotice deposit={flowDeposits} onSelect={inspectYear}/>
            </div>
          </div>
          <div className="bg-white">
            <FundingExplanation row={inspectedRow} rows={results.yearlyData} onSelect={setSelectedYear}
              real={showRealDollars} inflation={displayInputs.inflation} firstYear={currentYear}
              onSettings={openWithdrawalSettings} provisional={s.calculationValid === false} missingBudget={missingBudget} />
            {isCouple && <SpendableCashLedger rows={adjustedSpendableRows} />}
          <details className="plan-explanation"><summary>Withdrawal order by phase</summary>
          <div className="space-y-6 explanation-body">
          <p className="text-sm text-slate-600">The phase guide below is general background. “How expenses are covered” under Annual cash flow and the Account activity tab in Year by year show the projected withdrawals, required distributions and withdrawal order for your selected year.</p>
          {(!missingBudget || shortfall.status==='danger') && <>
            <PlanStatusBanner shortfall={shortfall} zeroFailed={spendingResult?.zeroFailed} planThroughAge={displayInputs.planThroughAge} isCouple={isCouple} maxSustainableSpending={maxSustainableSpending} plannedSpending={displayInputs.baseExpenses} />
            <PlanNarrative narrative={planNarrative} />
          </>}
          {/* Phase Guide — ranges derived from the same boundaries the engine uses */}
          <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm print:shadow-none print:border-slate-300 print-avoid-break">
            <h2 className="text-lg font-bold text-slate-900 mb-1">
              Your Retirement Phases Explained
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Each phase has different tax rules, available accounts, and
              income sources. Ages below come from your own inputs.
            </p>
            {(() => {
              const ssClaim = Math.max(62, displayInputs.ssAge);
              const rmdAge =
                s.rmdStartAge ||
                displayInputs.rmdStartAge ||
                defaultRmdStartAge(displayInputs.currentAge);
              const retireAge = displayInputs.retirementAge;
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {retireAge < 60 && (
                    <div className="border-l-4 border-amber-400 bg-amber-50 rounded p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="bg-amber-100 text-amber-800 text-xs font-medium px-2 py-0.5 rounded">
                          Bridge
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                          Ages {retireAge}–59
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        "Bridging" the gap until 59½ when retirement accounts
                        become fully accessible without penalty. Live off{" "}
                        <span className="font-medium">
                          cash, taxable assets + part-time income
                        </span>
                        .{" "}
                        {retireAge >= 55 ? (
                          <>
                            The <span className="font-medium">Rule of 55</span>{" "}
                            can make 401(k) withdrawals penalty-free — but only
                            from your{" "}
                            <span className="font-medium">
                              current employer's plan
                            </span>
                            , and only if that plan allows post-separation
                            withdrawals. Old 401(k)s and IRAs stay penalized
                            before 59½. This model optimistically assumes your
                            whole 401(k) qualifies.
                          </>
                        ) : (
                          <>
                            Retiring before 55 means the Rule of 55 never
                            applies — 401(k)/traditional IRA draws in this phase carry a{" "}
                            <span className="font-medium">10% penalty</span>{" "}
                            (flagged PENALTY in the table below). See the
                            "Accessing money before 59½" panel for a strategy.
                          </>
                        )}{" "}
                        Begin{" "}
                        <span className="font-medium">Roth conversions</span>{" "}
                        while in a low tax bracket.
                      </p>
                    </div>
                  )}

                  {retireAge < 65 && (
                    <div className="border-l-4 border-emerald-400 bg-emerald-50 rounded p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="bg-emerald-100 text-emerald-800 text-xs font-medium px-2 py-0.5 rounded">
                          Flex
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                          Ages {Math.max(60, retireAge)}–64
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        "Flexibility" — all retirement accounts now penalty-free. Draw from{" "}
                        <span className="font-medium">your brokerage account</span>{" "}
                        (often 0% capital gains tax at this income level).
                        Continue{" "}
                        <span className="font-medium">Roth conversions</span>{" "}
                        — no SS yet means room in low brackets.
                      </p>
                    </div>
                  )}

                  {ssClaim > 65 && (
                    <div className="border-l-4 border-sky-400 bg-sky-50 rounded p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="bg-sky-100 text-sky-800 text-xs font-medium px-2 py-0.5 rounded">
                          Medicare
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                          Ages 65{ssClaim - 1 > 65 ? `–${ssClaim - 1}` : ""}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {isCouple ? 'Each person switches healthcare estimates in their own Medicare start month.' :
                          'The plan switches healthcare estimates in your Medicare start month.'}{' '}
                        <button type="button" className="underline" onClick={()=>openSection('settings',healthcareSection)}>Review yearly healthcare costs</button>. Last window for{" "}
                        <span className="font-medium">Roth conversions</span>{" "}
                        before Social Security starts pushing up your taxable
                        income. Watch for{" "}
                        <span className="font-medium">IRMAA</span>
                        <TermInfo text={TERM_HELP.irmaa} /> (Medicare premium
                        surcharges based on income).
                      </p>
                    </div>
                  )}

                  <div className="border-l-4 border-indigo-400 bg-indigo-50 rounded p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="bg-indigo-100 text-indigo-800 text-xs font-medium px-2 py-0.5 rounded">
                        SS
                      </span>
                      <span className="text-xs font-semibold text-slate-700">
                        Ages {ssClaim}+
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      <span className="font-medium">Social Security</span>{" "}
                      starts at your claim age. Social Security and account withdrawals help
                      cover spending.{" "}
                      <span className="font-medium">Roth comes later in the preset order</span>{" "}
                      and can still be withdrawn if earlier sources do not cover the need.
                      “How expenses are covered” shows the projected withdrawals for each year. At {rmdAge}, RMDs begin from
                      your 401(k) or traditional IRA.
                    </p>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Early-retirement access strategy (Rule of 55 / pre-59½ bridge) */}
          <EarlyAccessStrategyPanel
            displayInputs={displayInputs}
            results={results}
            isCouple={isCouple}
            couple={isCouple ? normalizeCoupleInputs(inputs.couple) : null}
            adjust={adjust}
            showRealDollars={showRealDollars}
            maxSustainableSpending={maxSustainableSpending}
            cashStrategyImpact={cashStrategyImpact}
          />

          </div></details>
          </div>
          </div>
          </div>
          {/* A temporarily invalid input can leave the projection without any years. */}
          {inspectedRow ? <div className="year-workspace space-y-6">
          {!showAllYears && <InheritanceNotice deposit={deposits.get(inspectedRow.year)}/>}
          <YearInspector key={visit} tab={yearTab} setTab={selectYearTab} row={inspectedRow} rows={results.yearlyData} years={yearChoices} inputs={inputs} hidden={showAllYears} couple={isCouple}
            missingBudget={missingBudget} onSpending={reviewSpending} onSetting={openSetting}
            onReport={year=>openSearchResult({tab:'reports',reportRange:{from:year,to:year,year,section:yearTab==='accounts'?'assets':yearTab==='taxes'?'taxes':'spending'}})}
            onSelect={setSelectedYear} onShowAll={() => { trail.remember(); setShowAllYears(true); window.scrollTo({top:0}); }}
            real={showRealDollars} inflation={displayInputs.inflation} firstYear={currentYear}
            composition={inspectedRow.total > 0 && <><YearComposition row={adjustRow(inspectedRow)} maximum={retirementCompositionMaximum} real={showRealDollars} /><CompositionLegend rows={[inspectedRow]} /></>}
            fundingExplanation={inspectedRow.phase !== 'accumulation' && <FundingExplanation row={inspectedRow} real={showRealDollars} inflation={displayInputs.inflation} firstYear={currentYear} onSettings={openWithdrawalSettings} provisional={s.calculationValid === false} missingBudget={missingBudget} />}>
            {isCouple && <CoupleOwnerDetailGrid {...adjustRow(inspectedRow)} />}
          </YearInspector>
          <div className={`year-detail-table${showAllYears ? '' : ' is-closed'} bg-white rounded-lg border border-slate-200 shadow-sm print:shadow-none print:border-slate-300 print-page-break`}>
            <div className="all-years-heading">
              <div>
                <h2>All years</h2>
                <p>Projected retirement years · {dollarBasis}</p>
              </div>
              <div className="year-view-switch print:hidden" role="group" aria-label="Year table view">
                <button type="button" aria-pressed={!fullYearTable} onClick={() => setFullYearTable(false)}>{YEAR_TABLES.compact}</button>
                <button type="button" aria-pressed={fullYearTable} onClick={() => setFullYearTable(true)}>{YEAR_TABLES.full}</button>
              </div>
            </div>
            <div className="all-years-links print:hidden">
              <MoneyKey/>
              <button type="button" onClick={() => openYear(inspectedRow.year)}>‹ Back to {yearLabel(inspectedRow.year,inspectedRow)}</button>
              <details>
                <summary>How to read this table</summary>
                <div>
                  <p>Choose a year to see exact amounts. Compare spending and taxes with income and account withdrawals. A shortfall shows how much more you’d need to cover expenses.</p>
                  <p>Income includes spendable pay, Social Security and pensions. A Roth conversion moves money between accounts. It can affect taxes, but it doesn’t pay bills.</p>
                  <p>In Full detail, select a bar to see year-end balances by account and any credit card debt. Longer bars mean more assets. A dash means there’s no amount to show.</p>
                  <p>RMD means required minimum distribution. IRMAA<TermInfo text={TERM_HELP.irmaa} /> is a Medicare surcharge. Marketplace premium assistance<TermInfo text={TERM_HELP.aca} /> reduces your insurance premiums. Tax includes any early withdrawal penalties.</p>
                  {displayInputs.balanceInherited > 0 && <p>Inherited accounts include withdrawals under a Beneficiary Continuation Option (BCO)<TermInfo text={TERM_HELP.bco} />.</p>}
                  {isCouple && <p>Your age appears first, followed by your spouse’s. In Full detail, choose “Show figures by person” for each person’s income, withdrawals and transfers.</p>}
                </div>
              </details>
            </div>
            <div className="all-years-notices">
              <SaleNotice sale={flowSale?.homeSale} onSelect={openYear}/>
              <InheritanceNotice deposit={flowDeposits} onSelect={openYear}/>
            </div>
            {!fullYearTable && <CompactYearTable rows={retirementRows} adjustRow={adjustRow} summary={results.summary} selectedYear={inspectedRow.year} onSelect={openYear} />}
            <FullYearTable visible={fullYearTable} rows={retirementRows} adjustRow={adjustRow} summary={results.summary}
              selectedYear={inspectedRow.year} onSelect={openYear} real={showRealDollars} maximum={retirementCompositionMaximum}
              couple={isCouple} hasPension={displayInputs.pensionIncome > 0} hasInherited={displayInputs.balanceInherited > 0} />
          </div>

          </div> : activeTab==='years' && <p className="preview-note">
            We need a few more details to show your yearly figures.
            <button onClick={()=>navigate('history')}>Open Things to check →</button>
          </p>}
          <div className="report-notes space-y-6">
          {/* Explaining the ending balance / inheritance — only when the
              plan actually ends above today's total, otherwise it reads as
              mockery of a struggling plan */}
          {s.portfolioAtEnd > s.currentTotal && (
          <section className="portfolio-explanation print-avoid-break">
            <h2>
              Why might I have a larger portfolio at age {displayInputs.planThroughAge} than I have today?
            </h2>
            <p className="portfolio-intro">
              The dollar amount can grow even while you’re spending. Here’s how to read that number.
            </p>

            <div className="portfolio-factors">
              <div>
                <span className="portfolio-figure" aria-hidden="true">{fmtPct(displayInputs.postReturn)} a year</span>
                <h3>1. Withdrawals and growth</h3>
                <p>
                  Your plan assumes investments grow by {fmtPct(displayInputs.postReturn)} a year after retirement.
                  {rateAvailable ? 'Your first year’s withdrawals come to '+fmtPct(s.year1WithdrawalRate)+' of your starting portfolio.'
                    : 'The first-year withdrawal rate is unavailable because your portfolio starts retirement at $0 or less.'}{' '}
                  Taxes and the timing of market gains and losses can change how much you keep.
                </p>
              </div>

              <div>
                <span className="portfolio-figure" aria-hidden="true">{priceComparison}</span>
                <h3>2. Inflation and purchasing power</h3>
                <p>
                  With {fmtPct(displayInputs.inflation)} annual inflation, {priceComparison} at the end of {yearInText(finalYear, results)}.
                  The {fmtMoney(endingValueFuture)} in future dollars is roughly{' '}
                  <strong>{fmtMoney(endingValueToday)} in today’s purchasing power</strong>.
                  {!showRealDollars && ' Choose Today’s dollars to compare amounts at the same prices.'}
                </p>
              </div>

              <div>
                <span className="portfolio-figure" aria-hidden="true">{fmtMoney(s.portfolioAtEnd)}</span>
                <h3>3. What you might leave behind</h3>
                <p>
                  The ending portfolio value is a starting point. Debts, taxes and other costs can affect how much your family receives. See {PAGE_TITLES.estate} for an estimate.
                </p>
              </div>
            </div>

            <h3>Questions to check for each account</h3>
            <ul className="portfolio-questions">
              <li><strong>Roth IRA</strong> Would the withdrawals qualify for tax-free treatment? Check when the account was opened and who would inherit it.</li>
              <li><strong>401(k) or traditional IRA</strong> Check how much of a withdrawal could be taxable and what deadlines apply to each beneficiary.</li>
              <li><strong>Brokerage account</strong> Ask which cost basis would apply if your family sold the investments.</li>
              <li><strong>Cash and health savings accounts</strong> Check who’s named on each account. Ask how the HSA would be treated if someone other than a spouse inherited it.</li>
            </ul>

            <p className="portfolio-roth">
              <strong>How would a Roth conversion change the picture?</strong>{' '}
              {s.totalConverted > 0
                ? `Your plan moves ${fmtMoney(s.totalConverted)} to Roth accounts over time, measured in future dollars.`
                : 'Your plan currently has no Roth conversions.'}
              {' '}Use Roth conversions to compare the taxes you might pay along the way and your remaining portfolio value.
            </p>
          </section>
          )}

          {/* Notes */}
          <section className="estimate-notes print-avoid-break">
            <h2>How we estimate your results and what to double-check</h2>
            <div className="estimate-columns">
              <ul>
                <li><strong>Each year</strong> starts with your balances. We count income and withdrawals before applying investment growth. We use your inflation estimate for future federal thresholds beyond published years and the state schedule for New York.</li>
                <li><strong>Required withdrawals.</strong> We check workplace plans and IRAs separately for each person. If your spouse is more than ten years younger, check the sole beneficiary setting before using the joint life table.</li>
                <li><strong>Investment income.</strong> Cash interest and taxable brokerage income can affect taxes on Social Security, net investment income tax, Marketplace premium assistance and Medicare costs. We include ordinary investment income in total returns and adjust the cost basis for reinvestment. Only enter additional tax costs once.</li>
                <li><strong>Healthcare.</strong> We use the income history you enter or look back two years in the projection for Medicare surcharges. Check any missing years. For Marketplace premium assistance we use your eligibility, enrollment and benchmark premium. If we can’t reconcile the estimate, we show the cost without assistance.</li>
              </ul>
              <ul>
                <li><strong>Roth accounts.</strong> We track the waiting periods for Roth IRA withdrawals and conversions separately. We also keep workplace Roth accounts separate. Check your previous employer wages and plan options for catch-up contributions.</li>
                <li><strong>Health savings accounts.</strong> We count eligible expenses you identify toward tax-free withdrawals. We don’t automatically include regular insurance or Medigap premiums. We count nonmedical withdrawals after age 65 as taxable income.</li>
                <li><strong>Social Security.</strong> We check how earnings affect payments and adjust benefits. Without monthly pay details, we spread pay evenly across the first year of benefits and the year you reach full retirement age.</li>
                <li><strong>Couples.</strong> We assume you both live through the plan unless you enter a year of death. We then adjust income for the part of the year lived and use your survivor and filing choices. Transfers into a surviving spouse’s own account take place at the start of the following year. Review other inheritance choices with a professional.</li>
                <li><strong>Scheduled early withdrawals (SEPP).</strong> We use the account set aside for these payments. Enter previous payments and any tax or interest due for changing the schedule.</li>
              </ul>
            </div>
            <p>Actual returns, future laws and care costs can change how long your money lasts. Review important decisions and the details of your tax return with a qualified professional.</p>
          </section>

          <footer className="plan-actions">
            {activeTab === 'plan' && <NextSteps tab="plan" onGo={openSearchResult} simple={reading.simple}/>}
            {!invalidForSave && <SettingsExport inputs={displayInputs} sourceInputs={inputs} />}
          </footer>
          </div>
          </div>

          <PlannerPage id="strategies" {...pageProps}>{!validationIssue && !missingBudget && <PlanningPanel key={editorKey+(searchTarget?.revision ?? '')} initialKind={searchTarget?.kind} inputs={inputs} results={results} onRoth={openRoth} onGo={openSearchResult} onSetting={openSetting}/>}</PlannerPage>
          <PlannerPage id="center" {...pageProps}>{<ScenarioCenter dirty={isDirty} previewing={previewing} plans={savedScenarios} activeId={activeScenarioId}
            real={showRealDollars} busy={!storeReady || saveStatus==='saving'} canCreate={canCreate}
            onOpen={item=>item.id===activeScenarioId ? openSettingsPage('basics') : handleSelectScenario(item.id,true)}
            onChange={editScenario} onSave={handleSaveAsScenario} onCopy={item=>saveSnapshot(item.inputs,'Copy of '+item.name,'saved',item.fromSample===true)}
            onCompare={ids=>{review.select(ids.map(id=>'saved:'+id));review.setFocus(1);navigate('savedCompare');}}/>}</PlannerPage>
          <PlannerPage id="savedCompare" {...pageProps}>{<ComparePlans saved={available} review={review} real={showRealDollars}
            forecastPreview={previewing}
            onOpenSetting={(item,target)=>item.key==='draft' || (item.id===activeScenarioId && !isDirty && !previewing)
              ? openDifference(target) : handleSelectScenario(item.id,false,target)}
            onPreview={()=>navigate('compare')}
            onReport={year=>openSearchResult({tab:'reports',reportRange:{decision:true,year,request:++reportRequest.current}})}
            onEdit={() => navigate('settings')} onSave={canCreate ? handleSaveAsScenario : null} />}</PlannerPage>
          <PlannerPage id="forecast" {...pageProps}>{<Forecasts key={JSON.stringify([activeScenarioId,setupDraftKey,working.mode])}
            inputs={working} value={forecast} onChange={switchForecast} real={showRealDollars} onSetting={openSetting} onGo={openSearchResult}
            custom={profiles} onCustom={setProfiles} draft={rateDraft} setDraft={setRateDraft}
            onSave={()=>requestNewPlan(undefined,true)}/>}</PlannerPage>
          <PlannerPage id="accounts" {...pageProps}>{<AccountManager key={editorKey} {...planningProps}/>}</PlannerPage>
          <PlannerPage id="estate" {...pageProps}><EstatePlanner key={editorKey} {...planningProps}
            saveAction={showSave ? saveLabel : null} initialEstate={isCouple ? restorePoint.couple?.shared?.estatePlan : restorePoint.estatePlan}
            incomplete={incompleteEstate} onIncomplete={settings=>setEstateDraft(settings ? {key:editorKey,settings} : null)}/></PlannerPage>
          <PlannerPage id="annual" {...pageProps}><AnnualActions key={editorKey+(searchTarget?.actionYear ?? '')} initialYear={searchTarget?.actionYear} {...planningProps}/></PlannerPage>
          <PlannerPage id="snapshots" {...pageProps}><PlanHistory key={editorKey} {...planningProps}/></PlannerPage>
          <PlannerPage id="reports" {...pageProps}><RetirementReports key={editorKey} review={review} onReportSection={setReportSection} initialRange={searchTarget?.reportRange} {...planningProps}/></PlannerPage>
          <PlannerPage id="guardrails" {...pageProps}>{!validationIssue && !missingBudget && <SpendingGuardrails key={editorKey+(searchTarget?.actionYear ?? '')} initialYear={searchTarget?.actionYear} {...planningProps}/>}</PlannerPage>
          <PlannerPage id="roth" {...pageProps}>{!validationIssue && <RothExplorer key={editorKey} {...planningProps} onSettings={inspectRoth}
            reviewRequest={searchTarget?.mode==='edit' && searchTarget.actionYear ? searchTarget : null}
            pendingRef={rothDraftRef}
            step={searchTarget?.mode} owner={searchTarget?.view} onStep={openRoth} initialYear={selectedYear}
            missingBudget={missingBudget} saveAction={showSave ? saveLabel : null} onFinish={()=>navigate("roth")}/>}</PlannerPage>
          <PlannerPage id="taxReport" {...pageProps}>{!validationIssue && <TaxDashboard key={searchTarget?.revision} initialView={searchTarget?.view} {...planningProps}/>}</PlannerPage>
          <PlannerPage id="healthReport" {...pageProps}>{!validationIssue && <HealthcareDashboard key={searchTarget?.revision} initialView={searchTarget?.view} {...planningProps}/>}</PlannerPage>
          <PlannerPage id="timeline" {...pageProps}>{!validationIssue && <FinancialTimeline key={JSON.stringify([activeScenarioId,setupDraftKey,inputs.mode])}
            eventPreview={planningProps.eventPreview}
            selectedYear={selectedYear} onSelectYear={setSelectedYear}
            onGo={openSearchResult} scenarioId={activeScenarioId} draftKey={setupDraftKey}
            onBudget={()=>navigate('lifestyle')}
            inputs={inputs} results={results} real={showRealDollars} onYear={inspectYear} onApply={applyWorkingEdit}
            onPage={openSettingsPage} onSection={title=>openSection('settings',title)} onSetting={openSetting}
            onCost={title=>openSection('budget',title)} onStress={()=>navigate('stress')}/>}</PlannerPage>
          <PlannerPage id="decisions" {...pageProps}>{!validationIssue && !missingBudget && <DecisionCenter key={editorKey+(searchTarget?.revision ?? '')} initialMode={searchTarget?.mode} onGo={openSearchResult} budgetPending={budgetPending} {...planningProps}/>}</PlannerPage>
          <PlannerPage id="stress" {...pageProps}>{!validationIssue && !missingBudget && <StressLab key={editorKey+(searchTarget?.revision ?? '')} initialMode={searchTarget?.mode} initialStress={searchTarget?.stress} inputs={inputs} results={results}
            real={showRealDollars} onYear={inspectYear} onGo={openSearchResult} onSetting={openSetting} onIncome={()=>openSettingsPage('income')} onApply={applyWorkingEdit} onSave={saveSnapshot}/>}</PlannerPage>
          <PlannerPage id="compare" {...pageProps}>{!validationIssue && !missingBudget && (
            <ScenarioComparison results={results} onGo={openSearchResult} onSetting={openSetting}
              onPreview={(age,amount)=>compareScenarios(inputs,[age],[amount])[0]}
              onYear={inspectYear}
              onTest={option=>{review.testPreview(option);navigate('savedCompare');}}
              scenarios={scenarios} onSave={saveSnapshot}
              inputs={inputs}
              real={showRealDollars}
              onReal={() => setShowRealDollars(true)}
              adjust={adjust}
            />
          )}</PlannerPage>

          <PlannerPage id="risk" {...pageProps}>{!validationIssue && !missingBudget && (
            <RiskAnalysis
              onYear={inspectYear}
              onGuardrails={actionYear=>openSearchResult({tab:'guardrails',actionYear})}
              inputs={mcResults && mcInputsRef.current ? getDisplayInputs(mcInputsRef.current) : displayInputs}
              results={activeTab==='risk' && mcResults && mcInputsRef.current ? simulatePlan(mcInputsRef.current) : results}
              mcResults={mcResults}
              mcStale={mcStale}
              runMC={runMC}
              mcRunning={mcRunning}
              adjust={adjust}
              showRealDollars={showRealDollars}
              onSetting={openSetting}
              onReview={() => navigate('history')}
              onAssumptions={() => { navigate('settings'); setSettingsTarget({ title: 'Market ups and downs' }); }}
            />
          )}</PlannerPage>
          <PlannerPage id="risk" {...pageProps}>{!validationIssue && !missingBudget && <RiskPanel key={editorKey} inputs={inputs} age={displayInputs.planThroughAge} onSetting={openSetting} onReview={() => navigate('history')} />}</PlannerPage>

                </main>
                {activeTab !== 'plan' && !needsSpending && <NextSteps tab={activeTab} onGo={openSearchResult} simple={reading.simple}/>}
        </div>
        {showChanges && <aside className="changes-panel print:hidden" aria-label="Quick edits" onKeyDown={event => { if (event.key === 'Escape') closeChanges(); }}>
          <div className="changes-heading"><h2 ref={focusOnOpen} tabIndex={-1}>Quick edits</h2><button type="button" onClick={closeChanges}>Close</button></div>
          <p className="help-note"><strong>These edits change your current plan.</strong> You can undo them below. Your saved plan stays unchanged until you save.</p>
              <button type="button" className="underline" onClick={editCurrentBudget}>Edit retirement costs in Spending →</button>
          <KeyLevers inputs={inputs} isCouple={isCouple} update={update} updateCouple={updateCouple} />
          <BaselineControls comparison={comparison} baseline={baseline} inputs={inputs} results={results} previewing={previewing} onGo={openSearchResult} onSetting={openSetting}
            savedInputs={activeScenario && !activeScenario.isBase ? saveBaseline : null}
            onEdit={next=>{applyWorkingEdit(next);setMcResults(null);setDiagnostics(null);}}
            simulationStatus={mcResults && mcStale ? 'Run the market test again to include these changes.' : undefined}
            onCapture={() => setBaselineInputs(captureBaseline(inputs))}
            onRestore={async() => {
              if (editingRates && !await confirmAction('Undo the changes since your starting point and discard your unapplied forecast rates? Cancel to keep editing.', 'Undo and discard rates')) return;
              resetForecast();
              setEstateDraft(null);
              setInputs(captureBaseline(baselineInputs));
              setMcResults(null);
            }} />
        </aside>}
      </div>
      <PlannerChat
        key={`${activeScenarioId}-${inputs.mode}`}
        profile={chatProfile}
        onApplyChanges={applyChatChanges}
        compact
        floating
        open={chatOpen}
        onOpenChange={open => {
          if (open) return openAssistant();
          setChatOpen(false);
          document.getElementById('planner-help-trigger')?.focus();
        }}
      />
    </div>
  );
}

// ============================================================
// AI CHAT COMPONENT
// ============================================================

function renderInlineMarkdown(text) {
  const parts = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("`")) {
      parts.push(
        <code
          key={`${match.index}-code`}
          className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.85em] text-slate-800"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else {
      parts.push(
        <strong key={`${match.index}-strong`} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>,
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function renderChatText(text) {
  const lines = (text || "").split("\n");
  const blocks = [];
  let listItems = [];
  let listType = null;

  const flushList = () => {
    if (listItems.length === 0) return;
    const ListTag = listType === "ordered" ? "ol" : "ul";
    blocks.push(
      <ListTag
        key={`list-${blocks.length}`}
        className={`mb-3 space-y-1 pl-5 ${
          listType === "ordered" ? "list-decimal" : "list-disc"
        }`}
      >
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineMarkdown(item)}</li>
        ))}
      </ListTag>,
    );
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      return;
    }

    const heading = line.match(/^#{1,3}\s+(.+)$/);
    if (heading) {
      flushList();
      blocks.push(
        <p key={`heading-${blocks.length}`} className="mb-2 font-semibold text-slate-900">
          {renderInlineMarkdown(heading[1])}
        </p>,
      );
      return;
    }

    const bullet = line.match(/^[-*]\s+(.+)$/);
    if (bullet) {
      if (listType !== "bullet") flushList();
      listType = "bullet";
      listItems.push(bullet[1]);
      return;
    }

    const numbered = line.match(/^\d+\.\s+(.+)$/);
    if (numbered) {
      if (listType !== "ordered") flushList();
      listType = "ordered";
      listItems.push(numbered[1]);
      return;
    }

    flushList();
    blocks.push(
      <p key={`paragraph-${blocks.length}`} className="mb-2 last:mb-0">
        {renderInlineMarkdown(line)}
      </p>,
    );
  });

  flushList();
  return blocks;
}

function PlannerChat({
  profile,
  onApplyChanges,
  compact = false,
  floating = false,
  open = true,
  onOpenChange,
}) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Ask me about the current projection, withdrawal sequencing, tax tradeoffs, Roth conversions, or how to test a different spending pattern.",
      suggestions: [],
      caveats: [],
    },
  ]);
  const [draft, setDraft] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [needsCode,setNeedsCode] = useState(false);
  const [code,setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [appliedSuggestions, setAppliedSuggestions] = useState({});
  const collapsed = !open;
  const chatApiUrl =
    import.meta.env.VITE_CHAT_API_URL || `${import.meta.env.BASE_URL}api/chat`;

  const ask = async (question) => {
    const cleanQuestion = question.trim();
    if (!cleanQuestion || loading || !authorized) return;

    const userMessage = { role: "user", content: cleanQuestion };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setDraft("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch(chatApiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(code ? {Authorization: 'Bearer '+code} : {}) },
        body: JSON.stringify({
          question: cleanQuestion,
          messages: messages.slice(-4).map(({role,content})=>({role,content:content.slice(0,1500)})),
          profile,
        }),
      });
      if (response.status === 401) {
        setNeedsCode(true);
        setDraft(cleanQuestion);
        setMessages(messages);
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Chat request failed.");
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answerMarkdown || "No response returned.",
          suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
          caveats: Array.isArray(data.caveats) ? data.caveats : [],
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chat request failed.");
    } finally {
      setLoading(false);
    }
  };

  const exampleQuestions = [
    "Why is it recommending I spend so much cash early in retirement?",
    "I do not want to leave a large inheritance. What spending changes should I test?",
    "What is the tax tradeoff of these Roth conversions?",
  ];

  const shellClass = floating
    ? "fixed bottom-4 right-4 z-50 w-[min(460px,calc(100vw-2rem))] max-h-[calc(100vh-2rem)] resize overflow-auto bg-white rounded-lg border border-slate-300 shadow-2xl print:hidden"
    : "bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden print:hidden";

  return (
    <div className={`${shellClass} ${collapsed ? "hidden" : ""}`}
      onKeyDown={event=>{ if (floating && event.key==='Escape') onOpenChange?.(false); }}>
      <div className="px-5 py-3 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center justify-between gap-3">
          <h2 id="plan-chat-title" tabIndex={-1} className="text-lg font-bold text-slate-900">Ask AI about this plan</h2>
          {floating && (
            <button
              type="button"
              onClick={() => onOpenChange?.(!open)}
              className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              aria-expanded={!collapsed}
            >
              {collapsed ? "Show" : "Hide"}
            </button>
          )}
        </div>
        <label className="text-xs text-slate-700 mt-1 block leading-relaxed">
          <input type="checkbox" checked={authorized} onChange={e=>setAuthorized(e.target.checked)} /> Allow sending questions, up to four recent messages, selected financial inputs and summary figures to {new URL(chatApiUrl,window.location.href).host} and OpenAI. Names and plan notes are excluded. Keep identifying details out of messages.
        </label>
        <details className="text-xs mt-1"><summary>Review financial data to send</summary>
          <pre className="max-h-40 overflow-auto">{JSON.stringify(profile,null,2)}</pre>
        </details>
        {needsCode && <label className="block text-xs">Private chat access code
          <input className="block w-full border rounded p-1" type="password" value={code} autoComplete="off" onChange={e=>setCode(e.target.value)} />
        </label>}
      </div>

      {!collapsed && (
      <div className={`${compact ? "p-4" : "p-5"} space-y-4`}>
        <div className="flex flex-wrap gap-2">
          {exampleQuestions.map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => ask(question)}
              disabled={loading || !authorized}
              className="text-xs px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-50"
            >
              {question}
            </button>
          ))}
        </div>

        <div
          className={`border border-slate-200 rounded-lg bg-slate-50 overflow-auto p-4 space-y-4 ${
            compact ? "h-[280px]" : "h-[520px]"
          }`}
        >
          {messages.map((message, idx) => (
            <div
              key={idx}
              className={`flex ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[88%] rounded-lg px-4 py-3 text-sm leading-relaxed ${
                  message.role === "user"
                    ? "bg-indigo-600 text-white"
                    : "bg-white border border-slate-200 text-slate-800"
                }`}
              >
                {renderChatText(message.content)}

                {message.caveats?.length > 0 && (
                  <div className="mt-3 border-t border-slate-200 pt-2 text-xs text-slate-600">
                    <p className="font-semibold mb-1">Caveats</p>
                    <ul className="list-disc list-inside space-y-1">
                      {message.caveats.map((caveat, caveatIdx) => (
                        <li key={caveatIdx}>{caveat}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {message.suggestions?.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {message.suggestions.map((suggestion, suggestionIdx) => (
                      <div
                        key={suggestionIdx}
                        className="rounded border border-indigo-200 bg-indigo-50 p-3 text-xs text-slate-800"
                      >
                        <div className="flex justify-between gap-3">
                          <div>
                            <p className="font-semibold text-indigo-900">
                              {suggestion.title}
                            </p>
                            <p className="mt-1 text-slate-700">
                              {suggestion.rationale}
                            </p>
                          </div>
                          <span className="h-fit rounded bg-white px-2 py-0.5 text-[12px] font-medium text-indigo-700 border border-indigo-200">
                            {suggestion.confidence}
                          </span>
                        </div>
                        <div className="mt-2 space-y-1">
                          {suggestion.changes?.map((change, changeIdx) => (
                            <div
                              key={changeIdx}
                              className="rounded bg-white border border-indigo-100 px-2 py-1"
                            >
                              <span className="font-mono text-indigo-800">
                                {change.field}
                              </span>
                              : {String(change.currentValue)} -&gt;{" "}
                              {String(change.value)}
                              {change.note && (
                                <span className="text-slate-500">
                                  {" "}
                                  ({change.note})
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                        {appliedSuggestions[`${idx}-${suggestionIdx}`] && (
                          <div
                            className={`mt-2 rounded border px-2 py-1.5 ${
                              appliedSuggestions[`${idx}-${suggestionIdx}`]
                                .applied.length > 0
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-amber-200 bg-amber-50 text-amber-800"
                            }`}
                          >
                            {appliedSuggestions[`${idx}-${suggestionIdx}`]
                              .applied.length > 0
                              ? `Applied ${appliedSuggestions[`${idx}-${suggestionIdx}`].applied.length} input change${
                                  appliedSuggestions[`${idx}-${suggestionIdx}`]
                                    .applied.length === 1
                                    ? ""
                                    : "s"
                                }. The plan recalculated with the new values.`
                              : appliedSuggestions[`${idx}-${suggestionIdx}`].skipped.join(' ')}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            const result = await onApplyChanges(suggestion.changes);
                            setAppliedSuggestions((prev) => ({
                              ...prev,
                              [`${idx}-${suggestionIdx}`]: result,
                            }));
                          }}
                          className={`mt-3 text-xs px-3 py-1.5 rounded font-medium ${
                            appliedSuggestions[`${idx}-${suggestionIdx}`]
                              ?.applied.length > 0
                              ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                              : "bg-indigo-600 hover:bg-indigo-700 text-white"
                          }`}
                        >
                          {appliedSuggestions[`${idx}-${suggestionIdx}`]
                            ?.applied.length > 0
                            ? "Applied"
                            : "Apply These Inputs"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-sm text-slate-500">Thinking through the plan...</div>
          )}
        </div>

        {error && (
          <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            ask(draft);
          }}
          className="flex gap-2"
        >
          <textarea
            aria-label="Question about your retirement plan"
            maxLength={1500}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ask about cash drawdown, spending capacity, Roth conversions, taxes, or a change you want to test..."
            rows={compact ? 2 : 3}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={loading || !authorized || draft.trim().length === 0}
            className="self-stretch rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Send
          </button>
        </form>

        <p className="text-[12px] text-slate-400 leading-relaxed">
          AI answers can be wrong and are not financial, tax, or investment
          advice. Verify anything important with a professional before acting.
        </p>

        {!compact && (
          <p className="text-xs text-slate-500 leading-relaxed">
            Local development uses <span className="font-mono">/api/chat</span>.
            For GitHub Pages, set <span className="font-mono">VITE_CHAT_API_URL</span>{" "}
            to a separate backend endpoint that stores the provider API key server-side.
          </p>
        )}
      </div>
      )}
    </div>
  );
}

// ============================================================
// RISK ANALYSIS COMPONENT (Monte Carlo)
// ============================================================

function RiskAnalysis({
  inputs,
  onGuardrails,
  results,
  mcResults,
  mcStale = false,
  runMC,
  mcRunning,
  showRealDollars,
  onAssumptions,
  onSetting,
  onReview,
  onYear,
}) {
  const [marketYear, setMarketYear] = useState(null);
  const firstYear = results.yearlyData[0]?.year ?? PROJECTION_START_YEAR;
  const endYear = results.yearlyData.at(-1)?.year ?? firstYear;
  const adjustRisk = (value, year) => showRealDollars ? value / Math.pow(1 + inputs.inflation, year - firstYear + 1) : value;
  const chartData = (mcResults?.percentiles ?? []).map((p, index) => {
    const year = results.yearlyData[index]?.year ?? firstYear + index;
    const shown = value => Math.round(adjustRisk(value, year));
    return { year, age: results.yearlyData[index]?.age ?? p.age, spouseAge: results.yearlyData[index]?.spouseAge, 'Bad to good markets': [shown(p.p10), shown(p.p90)], 'Middle result': shown(p.p50) };
  });
  const selected = chartData.find(row => row.year === marketYear) ?? chartData.at(-1);
  const sale=homeSaleFor(inputs,results,showRealDollars);
  const deposits=inheritancesFor(inputs,results,showRealDollars).filter(d=>chartData.some(r=>r.year===d.year));
  const gifts=inheritanceMarkers(deposits);
  const canOpen = onYear && !mcStale && selected && results.yearlyData.some(row => row.year === selected.year);

  const noResults = mcResults != null && mcResults.invalidRunCount === mcResults.numSims;
  const diagnosis = mcResults && Number.isFinite(mcResults.successRate)
    ? diagnoseSuccessRate(inputs, results, mcResults)
    : null;

  return (
    <div className="risk-analysis space-y-6">
      <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
        <div className="risk-heading flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">
            Does your money last to age {inputs.planThroughAge} in good and bad markets?
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={runMC}
              disabled={mcRunning}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded font-medium transition disabled:opacity-50"
            >
              {mcRunning
                ? "Running 500 tests…"
                : mcStale && mcResults
                  ? "Run the test again (your plan changed)"
                  : "Run 500 market tests"}
            </button>
            <div role="status" aria-atomic="true" className="text-sm empty:hidden">
              {mcRunning ? <>
                <progress className="align-middle mr-2 max-w-full" style={{accentColor:'var(--primary)'}} aria-label="Running market tests" />
                Testing your plan across 500 different markets…
              </> : mcResults && <>
                {mcStale && 'Previous plan · '}
                <strong>{mcResults.numSims - mcResults.invalidRunCount} of {mcResults.numSims} tests completed</strong>
                {' · '}{mcResults.invalidRunCount} unresolved
              </>}
            </div>
          </div>
        </div>
        <p className="mt-2 mb-4">We test how often your money lasts to age {inputs.planThroughAge} across 500 simulated markets. Your plan stays the same.</p>

        {!mcResults && !mcRunning && (
          <div className="bg-slate-50 border border-slate-200 rounded p-6 text-center">
            <p className="text-sm text-slate-600">
              Press “Run 500 market tests” to see your results. It takes a few seconds.
            </p>
          </div>
        )}

        {mcResults && (
          <>
            {mcStale && (
              <div
                role="alert"
                className="mb-4 bg-amber-100 border border-amber-300 rounded p-3 flex items-start gap-2"
              >
                <span className="text-amber-700 font-bold" aria-hidden="true">
                  ⚠
                </span>
                <p className="text-xs text-amber-900 leading-relaxed">
                  <span className="font-semibold">
                    Your plan changed after this test ran.
                  </span>{" "}
                  {noResults ? 'Run the test again to see your results.' : 'The results below are for your old numbers. Run the test again to update them.'}
                </p>
              </div>
            )}
            {!mcStale && (noResults || mcResults.blockers.length > 0) && <RiskBlocked blockers={mcResults.blockers} partial={!noResults} onSetting={onSetting} onReview={onReview} />}
            {!noResults && <>
            <div className="risk-overview mb-5">
              <RiskSummary result={mcResults} flexible={inputs.flexibleSpending!==false} age={inputs.planThroughAge} stale={mcStale} onGuardrails={onGuardrails}/>
              <div
                className={`risk-results grid grid-cols-1 sm:grid-cols-3 gap-3 ${mcStale ? "opacity-60" : ""}`}
              >
                <MetricCard
                  label={`Typical amount left at age ${inputs.planThroughAge}`}
                  value={Number.isFinite(mcResults.finalP50) ? fmtMoney(adjustRisk(mcResults.finalP50, endYear)) : "Not known"}
                  sublabel={mcResults.finalP50 === 0 ? 'At least half the tests ended with $0 or less.' : `Half the tests left more, half left less. In ${yearInText(endYear,results)}, ${showRealDollars ? 'today’s' : 'future'} dollars`}
                />
                <MetricCard
                  label={`Left at age ${inputs.planThroughAge} if markets do badly`}
                  value={Number.isFinite(mcResults.finalP10) ? fmtMoney(adjustRisk(mcResults.finalP10, endYear)) : "Not known"}
                  sublabel={mcResults.finalP10 === 0 ? 'At least 1 in 10 tests ended with $0 or less.' : '1 in 10 tests left less than this'}
                />
                <MetricCard
                  label={`Left at age ${inputs.planThroughAge} if markets do well`}
                  value={Number.isFinite(mcResults.finalP90) ? fmtMoney(adjustRisk(mcResults.finalP90, endYear)) : "Not known"}
                  sublabel={mcResults.finalP90 === 0 ? 'At least 9 in 10 tests ended with $0 or less.' : '1 in 10 tests left more than this'}
                />
              </div>
            </div>
            {mcResults.isEstimate && <p role="status" className="risk-provisional">Some details in your plan are estimates, so treat these results as a rough guide. {mcResults.invalidRunCount>0 && `We couldn’t finish ${mcResults.invalidRunCount} of the tests, so we don’t show the amounts left at age ${inputs.planThroughAge}.`}
              {!mcStale && results.summary.modelNotices?.length>0 && <> <button type="button" className="underline" onClick={onReview}>Review the estimates in Things to check</button></>}
            </p>}

            {selected && <section className="risk-chart projection-view" aria-label="Yearly market results">
              <div className="pv-toolbar">
                <h3>How much could I have in different markets?</h3>
              </div>
              <p className="my-3">{mcStale && <strong>Previous plan · </strong>}Pick a year on the chart or use the arrows to see your year-end portfolio value in {showRealDollars ? 'today’s' : 'future'} dollars.</p>
              <SaleNotice sale={sale} onSelect={setMarketYear}/>
              <InheritanceNotice deposit={deposits} onSelect={setMarketYear}/>
              <div className="pv-content">
                <div className="pv-graph" role="group" aria-label="Range of year-end portfolio value across market tests">
                  <ResponsiveContainer width="100%" height="100%" minHeight={200} minWidth={0}>
                    <ComposedChart data={chartData} margin={{top:12+gifts.space,right:20,bottom:4,left:0}} accessibilityLayer
                      onClick={point => { if (point?.activeLabel != null) setMarketYear(Number(point.activeLabel)); }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false}/>
                      <XAxis dataKey="year" tickFormatter={year=>yearTick(year,chartData)} minTickGap={20} axisLine={false} tickLine={false} tick={{fontSize:13,fill:'var(--ink-tertiary)'}}/>
                      <YAxis tickFormatter={fmtMoney} width={68} axisLine={false} tickLine={false} tick={{fontSize:13,fill:'var(--ink-tertiary)'}}/>
                      {saleMarker(sale)}
                      {gifts.lines}
                      <Tooltip content={<ChartTooltip sales={[sale]} deposits={deposits}/>} labelFormatter={year=>yearLabel(year,chartData)+' · '+(showRealDollars?'Today’s dollars':'Future dollars')}
                        formatter={v => Array.isArray(v) ? v.map(x => fmtMoneyFull(x)).join(' to ') : fmtMoneyFull(v)}
                        isAnimationActive={false}/>
                      <Legend wrapperStyle={{fontSize:13}} formatter={label=><span style={{color:'var(--ink-secondary)'}}>{label}</span>}/>
                      <Area type="monotone" dataKey="Bad to good markets" stroke="none" fill="var(--chart-range)" fillOpacity={0.2} isAnimationActive={false}/>
                      <Line type="monotone" dataKey="Middle result" stroke="var(--chart-savings)" strokeWidth={3} dot={chartData.length===1} isAnimationActive={false}/>
                      <ReferenceLine x={selected.year} stroke="var(--chart-milestone)" strokeWidth={2}/>
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                <div className="pv-panel">
                  <YearControls rows={chartData} index={chartData.indexOf(selected)} onSelect={setMarketYear} label="Market test year"/>
                  <div aria-live="polite" aria-atomic="true">
                    <p>Middle result at the end of {yearLabel(selected.year,selected)}</p>
                    <strong>{fmtMoneyFull(selected['Middle result'])}</strong>
                    <dl>
                      <div><dt>Weaker markets</dt><dd>{fmtMoneyFull(selected['Bad to good markets'][0])}</dd></div>
                      <div><dt>Stronger markets</dt><dd>{fmtMoneyFull(selected['Bad to good markets'][1])}</dd></div>
                    </dl>
                  </div>
                  {canOpen && <button type="button" onClick={() => onYear(selected.year)}>See {yearLabel(selected.year,selected)} in my current plan →</button>}
                  {canOpen && results.yearlyData.some(row=>row.year===selected.year && row.phase!=='accumulation') &&
                    <button type="button" onClick={()=>onGuardrails(selected.year)}>Preview the spending rule for {selected.year} in a separate test →</button>}
                </div>
              </div>

              <div className="mt-5 p-4 bg-slate-50 border border-slate-200 rounded text-sm text-slate-700">
                <p className="font-semibold text-slate-800 mb-2">How to read this chart</p>
                <ul className="space-y-1.5 leading-relaxed list-disc list-inside">
                  <li>The <strong>dark line</strong> shows the middle result for each year. Half the tests ended that year with at least that much.</li>
                  <li>The <strong>shaded area</strong> shows where most results fell. The lower edge marks the bottom 10% of results and the upper edge marks the top 10%.</li>
                  <li>The wider the shaded area, the more the results varied in that year.</li>
                </ul>
              </div>
            </section>}

            <div className="risk-assumptions my-4">
              <span><strong>This test used:</strong> market ups and downs of {fmtPct(inputs.portfolioVolatility)} · {fmtPct(inputs.taxableAnnualTaxDrag)} a year lost to tax on brokerage growth · spend less after a bad year: {inputs.flexibleSpending!==false ? 'yes' : 'no'}.</span>
              <button className="text-action" onClick={onAssumptions}>Change these</button>
            </div>
            <RiskFixes fixes={mcResults.fixes} age={inputs.planThroughAge} stale={mcStale}/>

            {/* Why is the success rate what it is? */}
            {diagnosis && (
              <div
                className={`mb-5 bg-white border border-slate-200 rounded-lg overflow-hidden ${mcStale ? "opacity-60" : ""}`}
              >
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
                  <h3 className="text-sm font-bold text-slate-900">
                    Why did your money last to age {inputs.planThroughAge} in {fmtPct(mcResults.successRate)} of tests?
                  </h3>
                  <p
                    className={`text-xs mt-1 leading-relaxed ${
                      diagnosis.verdictTone === "good"
                        ? "text-emerald-700"
                        : diagnosis.verdictTone === "bad"
                          ? "text-rose-700"
                          : "text-amber-700"
                    }`}
                  >
                    {diagnosis.verdict}
                  </p>
                </div>
                <div className="divide-y divide-slate-100">
                  {diagnosis.factors.map((f, i) => {
                    const iconMap = {
                      positive: { symbol: "✓", bg: "bg-emerald-100", fg: "text-emerald-700" },
                      negative: { symbol: "!", bg: "bg-rose-100", fg: "text-rose-700" },
                      neutral: { symbol: "•", bg: "bg-amber-100", fg: "text-amber-700" },
                    };
                    const icon = iconMap[f.impact];
                    const severityBadge = {
                      high: {
                        text: "Big effect",
                        cls: "bg-slate-900 text-white",
                      },
                      medium: {
                        text: "Some effect",
                        cls: "bg-slate-200 text-slate-700",
                      },
                      low: {
                        text: "Small effect",
                        cls: "bg-slate-100 text-slate-600",
                      },
                    }[f.severity];
                    return (
                      <div key={i} className="px-4 py-3 flex gap-3">
                        <div
                          className={`flex-shrink-0 w-7 h-7 rounded-full ${icon.bg} ${icon.fg} font-bold text-sm flex items-center justify-center mt-0.5`}
                        >
                          {icon.symbol}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="font-semibold text-sm text-slate-900">
                              {f.title}
                            </span>
                            <span
                              className={`text-xs px-2 py-0.5 rounded font-medium ${severityBadge.cls}`}
                            >
                              {severityBadge.text}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {f.detail}
                          </p>
                          {f.withdrawalYear && !mcStale && <button type="button" className="metric-jump"
                            onClick={()=>onYear(f.withdrawalYear,'accounts')}>Review withdrawals in {f.withdrawalYear} →</button>}
                          {f.fix && (
                            <p className="text-xs text-indigo-700 mt-1.5 leading-relaxed">
                              <span className="font-semibold">What helps:</span>{" "}
                              {f.fix}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-xs text-slate-500">
                  Want to see what helps? Change something in “Quick edits”, then run the test again.
                </div>
              </div>
            )}

            <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded text-sm text-emerald-900">
              <p className="font-semibold mb-2">What is a good result?</p>
              <p className="leading-relaxed">Many planners are comfortable when the money lasts to the end of the plan in about 85% to 90% of tests or more. Well above 90% <em>may</em> mean you could retire earlier or spend more. Check first: lower your growth rate by 1% and run the test again.</p>
            </div>
            </>}
          </>
        )}

        <details className="risk-methodology"><summary>How this test works</summary>
          <p>Your plan assumes your investments grow by {fmtPct(inputs.postReturn)} every year in retirement. Each test picks random yearly growth while you work and after you retire. It then runs your whole plan, with taxes, required withdrawals, Medicare charges, early withdrawal penalties and your choices about cash.</p>
          <p>The growth rates you entered are used as averages. When growth jumps around, the ending portfolio value is usually a bit lower than with steady growth. Each year is picked on its own, so long market slumps and extreme crashes happen less often here than they can in real life.</p>
          <p>Bad years early in retirement hurt the most. You sell more investments while prices are low, so less is left to grow back.</p>
        </details>
      </div>

      <p className="text-xs text-slate-500 italic">
        These are estimates for learning, not financial, tax or investment advice. Check important numbers with a professional before you act.
      </p>
    </div>
  );
}

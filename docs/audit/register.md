# Financial Calculation Register

Next source review by 2027-03-31

Reviewed on December 29, 2026 Eastern time. Use [the audit procedure](README.md) for new reviews. The original examples below preserve the first findings. The [correction report](2026-12-29-followup.md) and follow-up sections record the current behavior. Amounts are in US dollars. A rate represents a decimal unless an entry says percentage points. Consult the exact inputs in each linked test before reusing a result.

| Section | Calculation IDs | Executable evidence |
| --- | --- | --- |
| [Tax, benefits and limits](tax.md) | TX01–TX14 | [Tax schedules and households](../../tests/audit-tax-independent.test.mjs) |
| [Healthcare and accounts](health-accounts.md) | HA01–HA13 | [Health costs and tax character](../../tests/audit-health-accounts.test.mjs) |
| [Household, property, estate and reports](household.md) | HH01–HH10 | [Ledgers](../../tests/audit-household.test.mjs) and [browser journey](../../tests/audit-journey.browser.cjs) |
| [Distribution tables and numerical methods](household.md#distribution-tables-and-numerical-methods) | M01–M05 | [Table and solver checks](../../tests/audit-methods.test.mjs) |
| [Markets, rankings and spending](risk.md) | RISK-01–RISK-13 | [Risk checks](../../tests/audit-risk-independent.test.mjs) |

Use each ID for the specific example or series of checks described in its section. For instance, TX01 has six test executions, one for each filing status and year. An ID can exercise many formulas. A passing example does not verify every combination.

## Planner review changes on December 30, 2026

These checks cover the year-end correction and the first three stages of the product review. The underlying projection rules still apply. This focused review leaves the full audit schedule unchanged.

| Area | Timing and worked examples | Executable evidence |
| --- | --- | --- |
| Year-end purchasing power | [HH01 · Summary](household.md#hh01--year-end-purchasing-power) | [Closing prices](../../tests/summary-charts.browser.cjs) |
| Cautions and spending cuts | [SC01–SC03](summary-decisions.md) | [Thresholds, essentials and routing](../../tests/summary-decisions.test.mjs) and [market results](../../tests/summary-decisions.browser.cjs) |
| Matched tests and the Decision summary | [DR01–DR06](decision-review.md) | [Comparisons](../../tests/decision-review.test.mjs) and [private output](../../tests/decision-review.browser.cjs) |
| Monthly budgets and dated events | [SP01–SP04](spending-previews.md) | [Costs and timing](../../tests/spending-previews.test.mjs) and [previews and copies](../../tests/spending-previews.browser.cjs) |
| Manual balance updates | [BR01–BR06](balance-review.md) | [Balances and ownership](../../tests/balance-review.test.mjs) and [Plan history](../../tests/balance-review.browser.cjs) |

## Scope beyond these examples

Read the current source alongside [account conventions](../ACCOUNT_RULES.md), [household timing](../HOUSEHOLD_RULES.md) and the [prior audit](../UNIFIED_AUDIT_VERIFICATION.md). Earlier handoffs, extracted engines and parity files can share assumptions and stale data. Do not use them as independent authorities.

The inventory command scans JavaScript and JSX under src, including workers and user interface code. It lists potential arithmetic, including nonfinancial operations. Inspect tables, constants, rounding, comparisons, selection logic, unrecognized defaults and ignored fields separately. Reconcile the list with the register on every review.

## Independent follow-up for all eight areas

The original review identified these areas for further work. Each now has independent calculations, executable examples and documented limits. Repeat them when the responsible code, source or model changes. The [household corrections](workflows-followup.md) also cover HH10 and M02. HH08 is included in [the account review](health-followup.md).

| Area | Calculations and sources | Independent evidence |
| --- | --- | --- |
| Survivor transitions | [TX05, TX07, TX11, TX14–16](tax-followup.md) | [Monthly benefits, both death orders, basis, transfers, payroll and tax](../../tests/audit-tax-independent.test.mjs) |
| Mixed healthcare coverage | [HA05, HA13, HA15–17, HA21–23](health-followup.md) | [Premiums, lookback, household and coverage changes, state review and cutoffs](../../tests/audit-health-accounts.test.mjs) |
| Cross-account basis and access | [HA01–04, HA14, HA18–20 and HH08](health-followup.md) | [Owners, inherited contracts, penalties and tax basis](../../tests/audit-health-accounts.test.mjs) and [estate](../../tests/audit-household.test.mjs) |
| Complex debt contracts | [D01–05](workflows-followup.md) | [Monthly schedules, loan payoff, borrowing, forgiveness and extra payments](../../tests/audit-contracts.test.mjs) |
| Optimizer combinations | [RISK-09–10 and RISK-17–18](risk-followup.md) | [Two-owner enumeration, ranking, funding and tax](../../tests/audit-risk-paths.test.mjs) |
| Correlated market and longevity paths | [RISK-08, RISK-11–12 and RISK-14–16](risk-followup.md) | [Historical starts, paired shocks, tail losses, inflation and extensions](../../tests/audit-risk-paths.test.mjs) |
| Migration, history and reports | [H01–04](workflows-followup.md) | [File versions, owners, history and price periods](../../tests/audit-history.test.mjs) and [Chromium print](../../tests/audit-followup.browser.cjs) |
| Interactive what-if paths | [W01–07](workflows-followup.md) | [Forecasts, stress, rankings and workers](../../tests/audit-what-if.test.mjs), [copies](../../tests/copy-drafts.browser.cjs) and [browser checks](../../tests/audit-followup.browser.cjs) |

Future returns, personal benefit entitlements, plan elections and unpublished law cannot be verified from the application alone. Document any unsupported assumption explicitly. Do not turn a regression or a plausible projection into a claim of individual eligibility.

## Finding and editing amounts · December 30, 2026

| Area | Calculation IDs | Executable evidence |
| --- | --- | --- |
| Budget display, zero and return feedback | [BS01–BS05](budget-sources.md) | [Inputs, search and reconciliation](../../tests/budget-sources.test.mjs) and [browser checks](../../tests/budget-sources.browser.cjs) |
| Monthly and annual equivalents beside category entries | [BS06](budget-sources.md#bs06--category-entry-equivalents) | [Unit changes, zero and rounding limits](../../tests/budget-entry.test.mjs) |
| Monthly calendar and source amounts | [MC01–MC09](monthly-calendar.md) | [Monthly arithmetic and source attribution](../../tests/monthly-calendar.test.mjs) and [opening, editing and returning to a month](../../tests/monthly-calendar.browser.cjs) |
| Adjustable annual spending examples and input links | [ES01–ES04](edit-sources.md) | [Rates, amounts and links](../../tests/edit-sources.test.mjs) and [reviewing and switching](../../tests/edit-sources.browser.cjs) |

## Shared control review on December 30, 2026

The control refresh changes the presentation of inputs and actions in App, AccountRules, AuditSummary, InheritanceList and PlannerWorkspace. The percentage conversions and rounding in AccountRules and AuditSummary are unchanged. Pagination and year navigation still select the same records. No calculation, rate, unit or timing rule changed.

The [control checks](../../tests/control-density.browser.cjs) open the sample plan, change and revert the retirement age in Quick edits, visit the planner pages and compare the exported plan with its original text. The export must match exactly. A separate before-and-after check with six spending categories kept the same $1,750 monthly budget and identical exported settings.

## Alert timing on December 31, 2026

| Area | Calculation IDs | Executable evidence |
| --- | --- | --- |
| Alert for pay that overlaps with Social Security | [TX17](tax-followup.md#tx17--when-pay-and-benefits-overlap) | [Start and end months, full retirement age and cases with no effect](../../tests/review-routing.test.mjs) |

## Age road and Summary’s joined charts, December 31, 2026

| Area | Calculation IDs | Executable evidence |
| --- | --- | --- |
| Which years the road marks as covered, where each year sits and the dollar lines, including amounts below zero | [SR01–SR03](summary-road.md) | [Coverage, positions and round amounts](../../tests/age-road.test.mjs) |
| Where each age sits on the small roads in the spending grid | [SR04](summary-road.md) | [Ages by their share of the plan](../../tests/scenario-comparison.test.mjs) |
| Each account group as a share of all account balances | [SR05](summary-road.md) | [A quarter, all, a sliver and none](../../tests/account-list.test.mjs) |
| The road beside each saved plan on Manage plans | [SR06](summary-road.md) | [Shared ages, a shortfall and a missing budget](../../tests/age-road.test.mjs) |
| The bars under the market test rates | [SR07](summary-road.md) | [Drawn width against the printed count](../../tests/summary-decisions.browser.cjs) |
| Which years an empty account is left out of the portfolio chart | [SR08](summary-road.md) | [A balance that empties, returns and stays at zero](../../tests/age-road.test.mjs) |

The redesign moves and redraws figures the planner already had. Income, account withdrawals, living expenses, taxes and the amount still needed come from the same `yearFigures` helper as before. No projection, rate, unit or timing rule changed. The edits to App, AuditSummary, ProjectionExplorer, RetirementOutlook, SpendingPreviews and sectionSummaries change layout, punctuation and which component shows a figure. So do the later edits to AccountManager, CostDashboards, PlannerWorkspace, ScenarioCenter, SpendingGuardrails, guardrailModel and yearAnswer. When to cut spending draws its charts from the preview rows it already listed in the table.

## Pasted percentages, December 31, 2026

| Area | Calculation ID | Executable evidence |
| --- | --- | --- |
| Percentages in pasted settings text | [H05](workflows-followup.md#h05--percentages-in-pasted-settings) | [Values with a % sign, plain numbers and skipped lines](../../tests/unified-safety.test.mjs) |

## One person and couple projections, December 31, 2026

| Area | Calculation ID | Executable evidence |
| --- | --- | --- |
| The two projections agree on matching households | [HH11](household.md#hh11--matching-households-in-both-projections) | [Seven matching plans](../../tests/single-couple.test.mjs) |

## Review schedule

Check IRS brackets, inflation adjustments and contribution limits, SSA wage and earnings limits, CMS premiums, HHS poverty guidelines, IRS premium credit percentages, New York instructions, the market dataset and December CPI when new publications appear. Distinguish the year of publication from the applicable income or coverage year. Keep checked editions and identify any extrapolated values explicitly. Review the sources at least quarterly and immediately after a rule change. Document the date, new and unchanged rules and resulting tests before moving the review date forward.

## Quick edits result, January 1, 2027

| Area | Calculation ID | Executable evidence |
| --- | --- | --- |
| The change in the closing portfolio and the first year with a shortfall, in the dollars chosen for the page | [QE01](summary-decisions.md#qe01--what-an-edit-in-quick-edits-changes) | [Both dollar views, different inflation and shortfalls](../../tests/quick-edits.test.mjs) and [the panel beside Summary](../../tests/quick-edits.browser.cjs) |

## Yearly update, first answer and closed rows, January 1, 2027

| Area | Calculation ID | Executable evidence |
| --- | --- | --- |
| Moving a plan’s first year, ages, loans, property and inherited cash together | [YU01](year-update.md#yu01--moving-a-plan-to-a-new-first-year) | [Schedules, payoff dates and a repeated projection](../../tests/year-update.test.mjs) |
| Entered balances against the plan, and the result before and after | [YU02–YU03](year-update.md#yu02--entered-balances-against-the-plan) | [Totals with card debt and a separate preview](../../tests/year-update.test.mjs) and [cancel, apply, save and copy](../../tests/yearly-update.browser.cjs) |
| Where the first few amounts go in a new plan | [QS01](year-update.md#qs01--the-first-answer-from-a-few-amounts) | [Limits, couples and retirees](../../tests/quick-start.test.mjs) and [the start page](../../tests/first-answer.browser.cjs) |
| The amounts on Summary’s closed rows | [SR09](summary-road.md#sr09--amounts-on-summarys-closed-rows) | [A covered year, a shortfall and both dollar views](../../tests/summary-rows.test.mjs) |
| When Year by year says “You’re covered this year” | [SR01](summary-road.md#sr01--which-years-are-covered) | [Paid in full, $12 unpaid, a shortfall and no budget](../../tests/year-answer.test.mjs) |
| The value on each section’s row, including account totals, yearly contributions and counts | [SR10](summary-road.md#sr10--figures-on-the-section-rows) | [Shared and personal totals, $0, blanks and a partner without an HSA](../../tests/section-summaries.test.mjs) |

Summary’s closed sections, the dates on Spending, yearly spending in Quick edits and the review links move or repeat figures the planner already had. No projection, rate, unit or timing rule changed.

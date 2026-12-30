# Everyday budgets and event previews

Reviewed December 30, 2026. These are presentation and scenario construction rules for the existing annual projection. The dated product requirements are recommendations 03 and 07 of the December 30, 2026 local product review, pages 12–13, 21 and 23. The sources for timing and calculation conventions are the [household rules](../HOUSEHOLD_RULES.md), [household register](household.md) and [spending search register](risk.md), checked December 30, 2026. The rules below introduce no new legal, tax or market assumptions.

The [preview model](../../src/ui/spendingPreviews.js) creates an alternative without modifying the original. The [panels](../../src/ui/SpendingPreviews.jsx) display conditional results from the same projection as the rest of the plan. Apply changes the working plan. Saving a separate copy uses the tested inputs and keeps the original open. The [independent arithmetic tests](../../tests/spending-previews.test.mjs) and [browser workflow](../../tests/spending-previews.browser.cjs) use fictional US dollar amounts. The independent examples assume zero inflation and returns, no other costs or income and annual calendar years starting in 2026 unless stated.

## SP01 · Monthly equivalents

`spendingLevels` reads the first projected retirement age. For a couple, the earlier retirement date determines the primary person's age. It uses [budgetAtAge](../../src/finance/lifestyle.js) for the active categories at that age. The full-year figure in today’s prices is the sum of monthly amounts times 12, the existing budget scale and the phase percentage divided by 100. For the tested amount, replace the target with the spending search result via [scaledBudget](../../src/finance/fundingStatus.js). With a simple annual budget the target itself is the yearly figure. Divide each annual amount by 12 before formatting. The table excludes taxes, healthcare, housing, debts and one-time bills entered separately. It describes full-year amounts before partial-year and survivor adjustments.

- $51,000 / 12 = $4,250. A supplied $59,000 test result gives $4,916.67 monthly. Round only for display to the nearest cent, with no decimals on whole dollars.
- At age 60, a $1,000 category includes $400 essential and another $500 starts at 61. The $18,000 annual reference scales to $36,000 for the current target. In a 75% phase the current amounts are $600 essential and $1,500 desired each month. A tested $18,000 target gives $750 monthly.
- A missing budget has no table. Confirmed zero displays $0. A missing test result leaves the current amounts unchanged without a tested row.

## SP02 · Ten projected retirement years of extra travel

`travelPeriod` starts in the later of the first projected year and first retirement year. It ends in the earlier of the final projected year and that start plus nine, inclusive. The first partial year counts. `travelPlan` applies the current scale to all categories, splits overlapping Travel rows at the boundaries, then adds the monthly amount in today’s dollars. It adds the same amount to essential and desired only for an essentials-only plan. Otherwise the increase is discretionary. A simple annual budget carries over as one unprotected category equal to the annual amount divided by 12. This preserves the previous eligibility for spending cuts. The existing schedule handles phases, inflation, partial years and survivor overrides. The first affected year is the first changed projected spending row within the window. A zero change from those adjustments cannot be applied.

- Starting with $300,000 in cash, $12,000 annual costs and 12 years, $500 per month adds $6,000 per full year for ten years. Closing cash is $300,000 − 12 × $12,000 − 10 × $6,000 = $96,000. Spending at age 69 is $18,000 and returns to $12,000 at age 70.
- A one-year retirement receives one year of travel. Years before retirement remain unchanged. Tests also cover pre-existing trips, a doubled budget scale, protection of essentials and rejection of nonpositive travel.

## SP03 · One-time expense or cash gift

`eventPreview` uses [stressedPlan](../../src/ui/stressModel.js) to create a fresh one-time cost, then sets the chosen month. The [annual schedule](../../src/finance/schedule.js) includes the amount once in that year’s dollars if the month falls within the projection. A cash gift here is a bill with no gift tax calculation. A prior cost requires explicit replacement in the preview. Cancel preserves the original and each person’s settings.

For a couple with $300,000 in cash and 12 years of $12,000 annual spending, replacing a March 2027 bill of $4,000 with $8,000 in June 2029 gives $300,000 − 12 × $12,000 − $8,000 = $148,000. The first affected year is the earlier of the removed and new costs. Here it is 2027, when the original bill disappears. Without consent the original bill remains. Month 13 and a year past the projection are rejected.

## SP04 · Additional property and comparison

`eventPreview` appends a dated purchase using the [existing property model](../../src/finance/propertyDebt.js). Purchase cash equals the January price in purchase-year dollars minus the loan. The purchase-year payment amount sums that year’s scheduled monthly installments. Ownership costs and after-tax rent are entered in today’s annual dollars. Their projected amounts follow inflation and stop in January of the sale year. Equity is separate from portfolio value. Existing properties and debts remain in the projection. The event detail reads only the new property.

For a $60,000 purchase in 2027 with a $24,000 interest-free loan over 24 months, cash needed is $36,000. Twelve installments at $1,000 and $3,000 ownership costs bring that year’s new bills to $51,000. A January 2028 sale at the same price without charges gives $48,000 after paying off $12,000. No extra ownership costs remain. With $300,000 opening cash and $13,000 in existing annual bills for 12 years, ending cash is $141,000. With $40,000 at the start, the first shortfall occurs in 2027. A same-year sale is rejected.

The SP04 browser regression starts with an unapplied $100,000 property in Spending. A $32,000 timeline purchase previously replaced that draft when applied. The preview now offers a return to the draft or a separate copy containing only the new purchase. It leaves the original plan and draft intact. Applying another property becomes available after resolving the draft.

For SP02–04, [stressFigures](../../src/ui/stressModel.js) reads the first shortfall from the existing funding status. For today’s dollars, divide the ending portfolio by (1 + inflation) raised to the count of projected years. Divide each year’s unpaid bills by the same factor raised to the number of years since the first year before summing. In future dollars the factor is one. For example, at 10% inflation, $110,000 after one year is $100,000 today. Zero inflation leaves the figures unchanged. See HH01 for timing. The independent tests require exact whole-dollar balances and dates. Comparison figures are displayed to the nearest dollar.

The browser scenarios repeat the product review examples for Alex as workflow regressions. The 2032 cabin has a $200,000 cash price, $5,000 annual costs and no financing, rental income, growth or sale. The first gap is 2057. Extra travel from 65 through 74 leaves $689,696 in future dollars. These review examples check continuity with the original model. The independent arithmetic expectations are the cash-only cases above.

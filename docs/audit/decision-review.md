# Comparing plans in the same markets and printing a decision summary

Reviewed December 30, 2026. These are display and workflow checks. The projection, account rules and market generator are unchanged. Dollar examples use US dollars.

## DR01 · Coverage in matched markets

The [existing worker](../../src/finance/pairedMarkets.worker.js) runs [pairedMarkets](../../src/finance/pairedMarkets.js) once for the selected plans with 500 trials and seed 721. A single source plan determines calendar-year investment and cash returns before fees. Each plan uses its own projection dates, inflation, fees, tax inputs and budget. The test replaces any one-time retirement shock and does not permit automatic spending cuts. Spending adjustments in the plan still apply. This is a model convention, not a benefit or tax rule. See the [market review](risk-followup.md) and [funding bounds](../../src/finance/fundingStatus.js) as reviewed on December 30.

[matchedResult](../../src/ui/decisionReview.js) formats the same worker results beside the comparison, in the full table and on the report. For F funded, U unresolved and N requested trials, the endpoints are F/N and (F + U)/N. A completed comparison shows (alternative funded − baseline funded) × 100 / N percentage points. Use the counts before rounding. Each percentage is displayed to one decimal place. Do not show a difference if dates differ or either member of the pair has even one unresolved trial. The full table retains the existing sampling intervals. The display does not interpret a test frequency as a guarantee.

The independent counts in [DR01](../../tests/decision-review.test.mjs) give 352/500 = 70.4% and 218/500 = 43.6%, so the difference is −26.8 percentage points. Reversing the comparison gives +26.8. Equal counts give 0. For 218 funded and one unresolved the range is 43.6%–43.8%. Require exact displayed strings and differences in these examples.

## DR02 and DR03 · What reaches the page

[decisionSheet](../../src/ui/decisionReview.js) uses the same [projectChoice and groupReport](../../src/ui/savedComparison.js) as Compare plans. It labels the whole projection for each alternative. The selected year changes only the year being examined. Every projected calendar year carries the ages from that plan. A year outside the other plan has no value. An absent budget or unresolved projection prevents the report. A confirmed zero is an amount.

For a projection starting in year S, flows in year Y use (1 + annual inflation) raised to Y − S as the divisor for today’s dollars. Year-end portfolio values use one more period. Future dollars use 1. Income tax and penalties sum the annual full income tax when present, otherwise the reported tax, excluding payroll taxes. Healthcare sums annual medical costs excluding separate long-term care. The everyday budget is the entered annual amount at today’s prices before phases. The first shortfall follows the existing funding test. Compare the rounded ending portfolio values only when the full dates match. The starting budget and dates are never rescaled by the selected year.

[DR02](../../tests/decision-review.test.mjs) starts with $101,000 in a qualified Roth account. Withdraw $1,000 or $2,000 at the start of the only year. At 10% growth the closing values are $110,000 and $108,900, a difference of −$1,100. At 10% inflation they buy $100,000 and $99,000 at opening prices. [DR03](../../tests/decision-review.test.mjs) compares a 2026–2027 couple aged 60 and 58 at the start with a one-year plan that has no assets and a $25,000 bill. The couple has $101,000 against two $1,000 bills with zero growth, so no gap. The other plan falls short in 2026 at age 60. Only the couple has a 2027 balance, at ages 61 and 59. Require exact calendar labels, whole-dollar figures and no difference for unmatched periods.

## DR04 · Reuse and privacy

[The browser check](../../tests/decision-review.browser.cjs) replays the fictional 65/63 household from the December 30 review, pages 15–16. The original 70.4% and 43.6% observations are consistency controls. DR01 independently checks the arithmetic. Verify a single result survives the switch to Reports, the selected year and both dollar settings. A different market source, a changed plan or cancellation clears the old rates. A temporary alternative from Retirement age & spending is never saved by this test.

[DecisionSummary](../../src/ui/DecisionSummary.jsx) uses an explicit set of numbers, dates and reviewed sentences for the preview, print and CSV. Plan titles, names, account and beneficiary labels, instructions, journal entries and tasks are outside that set. The result still contains sensitive amounts and dates. Test the one-page Letter layout and absence of private markers in Chromium print media and CSV. Check 390 px width and keyboard operation. This does not test physical printers or identify an individual’s actual retirement prospects.

## DR05 and DR06 · Expired previews and additional plans

An edit or plan switch invalidates the temporary retirement preview. [Comparison choices](../../src/ui/savedComparison.js) reserves the expired slot. [The shared review](../../src/ui/useDecisionReview.js) withholds results until the user replaces or removes it. In [DR05](../../tests/decision-review.test.mjs), Plan A and a preview must never silently become Plan A and a draft or another saved plan. Expect no report or export, including after swapping the preview into A. A fresh preview still works.

The matched test runs on every selected plan. When A and B are ready but Plan C lacks a budget, [DR06](../../tests/decision-review.test.mjs) requires a notice identifying C. The projected rows for A and B stay identical to the case where C is ready. [DR04](../../tests/decision-review.browser.cjs) also checks the four-plan case. Keeping just the displayed pair removes the other selections, resets the market source to A and enables a new test without changing saved plans. After an edit expires a preview, require an explicit replacement before enabling export. Check the exact selection, warning and absence of old rates.

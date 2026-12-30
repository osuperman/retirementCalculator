# Summary cautions and the cost of spending cuts

Reviewed December 30, 2026 against the December 29 [market examples](risk.md), [household timing](household.md) and [funding rules](../../src/finance/fundingStatus.js). These comparisons describe the planner’s assumptions. They introduce no new investment, benefit or tax rules. See [independent examples](../../tests/summary-decisions.test.mjs) and [browser checks](../../tests/summary-decisions.browser.cjs).

## SC01 · Early withdrawals and the final balance

[computeShortfallInfo and diagnoseSuccessRate](../../src/finance/engine.js) use the first full retirement year when its withdrawal rate is available, otherwise the first retirement year. Divide gross withdrawals by the positive opening portfolio, both in US dollars. An unavailable rate cannot trigger a high withdrawal caution. The horizon includes all retirement rows. The planner uses 4% through 30 years, 3.5% from 31 through 40 and 3.25% for longer periods.

[Summary](../../src/ui/outlookModel.js) flags a rate at least 0.5 percentage points above the guide. In a 30-year example 4.49% falls below the threshold and 4.5% reaches it. The separate market diagnosis uses the existing strict comparisons above 0.5 and 2 points for its two adverse levels. Neither projects that share for all years. In a partial first year, $5,700 withdrawn from $100,000 the following full year gives 5.7% in that year.

The second Summary flag compares the last close with the first retirement close, both in future dollars. $29,999 is below 30% of $100,000. $30,000 is at the boundary and clears that flag. When the first close is nonpositive, explain the missing comparison base. Show both reasons when applicable. Projected unpaid bills take precedence. Compare unrounded ratios, exact classifications and dates. Show the observed rate to one decimal place and the guideline to at most two.

## SC02 · Retirement age and spending

The [comparison grid](../../src/ui/scenarioComparison.js) uses the closing portfolio in today's dollars from [App](../../src/App.jsx) and the option’s annual everyday budget at today's prices. It marks a funded result as close when the balance is strictly below five annual budgets. At $51,000, $254,999 is below the threshold and $255,000 reaches it. A confirmed $0 does not trigger this warning. Unpaid bills and invalid plans take precedence. Require exact classifications.

## SC03 · Matched budgets

The [market worker](../../src/finance/summary.worker.js) and [spending rule comparison](../../src/ui/guardrailModel.js) run the existing model with cuts off and on, using the same 500 simulated markets and seed 721. The [results](../../src/ui/SpendingCutResults.jsx) show the share of requested tests with all bills paid. The low bound counts funded tests, the high bound also includes unresolved tests. Multiplying the low bound by the requested count and rounding recovers the funded count when complete. A range replaces a point estimate when unresolved.

Count each completed flexible test with any positive annual spending reduction once. Divide summed years with reductions and summed nominal US dollars forgone over all completed runs by the number of runs with reductions. Show no average if none had a cut. A cut does not establish that the rule prevented a gap. The separate yearly preview uses the loss or plan assumptions displayed there.

At zero interest, inflation, tax and fees, two $51,000 bills from $100,000 leave $2,000 unpaid. A decline over 10% triggers a 10% cut for year two. Each of seven identical tests then cuts $5,100 for one year and ends at $3,100. With $11,400 protected, $600 optional and $4,000 healthcare, a 100% cut of extras leaves $68,600 after two years. Essentials alone give no cut. Require exact counts and dollars for these fixtures. Display rates and average years to one decimal and total spending to the nearest dollar.

The 2026–2061 fictional plan in the December 30 review is a reproducibility check. Without cuts 352 of 500 tests covered bills (70.4%). With cuts allowed 368 did (73.6%). Of 500 completed flexible tests, 388 had cuts averaging 4.2 years and $41,414 in total. The browser regression checks those displayed values and the selected year.

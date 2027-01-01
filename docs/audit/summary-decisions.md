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

## QE01 · What an edit in Quick edits changes

Reviewed January 1, 2027. The price date follows [HH01](household.md#hh01--year-end-purchasing-power). No projection, rate or timing rule changed, and no new source applies. Until this date the panel always showed future dollars, even with Today’s dollars selected, so it disagreed with Summary.

- **Shown as:** the result above the entries in Quick edits, and “On its own” beside one of several edits. Before any edit, the same box shows the open plan’s closing value.
- **Formula:** closing value = projected closing portfolio ÷ `(1 + i) ^ (last year − first year + 1)` in today’s dollars, or the projected closing portfolio in future dollars. Round each closing value to the dollar, then subtract the plan before the edits from the edited plan. Show each amount rounded to $0.01 million from $1 million, to $1,000 from $10,000, and to the dollar below that. Rounding can make the change differ from the two amounts by one unit. Summary shows both to the dollar. Each bar’s length is its amount divided by the larger of the two, with nothing below $0.
- **Inputs and units:** both plans’ closing portfolios in US dollars and each plan’s own inflation `i` as a decimal. “Before” is the plan opened or the last “Start comparing from here”. “Last save” is the saved plan.
- **Assumptions:** constant inflation. Show no amount when the two plans cover different years, a projection is incomplete or everyday costs are missing. Name a shortfall only when a plan has one, using the first year from `computeShortfallInfo`.
- **Code:** `planEffect`, `planStanding`, `effectDescription` and `testSetting` in [changeEffects](../../src/ui/changeEffects.js), shown by [ChangeReview](../../src/ui/ChangeReview.jsx).
- **Worked example:** two retirement years at 10% inflation with no growth, tax or income. $123,100 pays $1,000 and $1,100 and closes at $121,000. Divide by 1.21 for $100,000. Adding $12,100 of cash closes at $133,100, or $110,000. Expect $12,100 more in future dollars, shown as $12K, and $10,000 more in today’s dollars, shown as $10K.
- **Different inflation:** changing 10% to 0% makes the second year cost $1,000 and closes at $121,100. Expect $21,100 more than $100,000 in today’s dollars.
- **Shortfall threshold:** $1,500 pays 2026 and falls short in 2027. $500 falls short in 2026 instead. $123,100 removes the shortfall.
- **No effect:** at 0% inflation both dollar views show the same amounts. An edit that leaves the closing value unchanged says the ending value would stay about the same.
- **Tolerance:** exact to the dollar before display rounding. Bars within 1%.
- **Test ID:** QE01 in `tests/quick-edits.test.mjs`. `tests/quick-edits.browser.cjs` compares the panel with Summary in both dollar views.

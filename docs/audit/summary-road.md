# Age road and Summary’s joined charts

Checked on December 31, 2026. These entries cover how the planner draws figures from the projection. Summary, Financial timeline, Portfolio over time, Year by year and Roth conversions share one road, so SR01 and SR02 apply to all five. Market crash & other setbacks and Find changes to try use the same road for the tested plan, with that plan’s own rows and summary. Portfolio over time also shows the chosen year’s exact portfolio value, the same row total as on Summary and Year by year. They add no projection rule and use no outside source.

## SR01 · Which years are covered

- **Shown as:** the colored road under the age plates, and its spoken description.
- **Formula:** a year is not covered when `isShortfallYear(row, summary)` is true. That is the rule behind the headline and the shortfall alert. Other years are "Before retirement" while the row's phase is `accumulation`, and "Covered" after that. Neighboring years with the same answer form one stretch. When the first stretch that isn't covered runs to the end of the plan, the years left equal the last age minus the first age in that stretch.
- **Inputs and units:** `unmetCashFlow` in the row's own future dollars, `year1Spending` and `totalUnmetCashFlow` from the summary. Ages are whole years.
- **Assumptions:** without an everyday budget the planner can't say a year is covered, so those years carry no label.
- **Code:** `roadStretches` in `src/ui/ageRoad.js`.
- **Worked example:** a plan runs from 60 to 70 with retirement at 62. Bills go unpaid from 67 to 70. The road reads "Before retirement" for 60 to 61, "Covered" for 62 to 66 and "3 more years of expenses to cover" from 67, because 70 − 67 = 3.
- **No effect:** a $1 rounding gap at 66 leaves the road unchanged. A gap at 64 alone that closes at 65 reads "Not covered" with no count.
- **Tolerance:** exact.
- **Sentence on Year by year:** “You’re covered this year” follows the same rule and is stricter. The year also needs living costs, a named source and less than $1 unpaid. Spending of $54,000 and taxes of $6,000 need $60,000. With $60,000 from cash the year is covered. With $59,988 and $12 unpaid, the sentence makes no claim. Code: `yearAnswer` in `src/ui/yearAnswer.js`. Test: “only a year with a budget and every bill paid is called covered” in `tests/year-answer.test.mjs`.
- **Test ID:** SR01 in `tests/age-road.test.mjs`.

## SR02 · Where each year sits

- **Shown as:** the plates, ages, year line, curve and bars, which share one scale.
- **Formula:** center of year *i* = left edge + (*i* + 0.5) × (width − left edge − 8) ÷ number of years, in pixels. The left edge is 8, or 52 when retirement starts in the first 12% of the years, which leaves a margin for the dollar labels.
- **Code:** `yearCenter`, `roadLeft`, `placePlates`, `roadTicks` and `tickPlace` in `src/ui/ageRoad.js`.
- **Worked example:** 11 years across 1,116 pixels gives (1,116 − 16) ÷ 11 = 100 pixels a year. The first year centers at 58 and the last at 1,058.
- **Ages under the road:** an age is centered on its year unless that would put it more than 8 pixels past either end. Then it moves in, and its tick stays on the year. On a 358-pixel road, a 62-pixel age for a year centered at 345 sits at 358 + 8 − 31 = 335. A 40-pixel age stays at 345.
- **Tolerance:** exact in the calculation. Browsers can round a drawn line by up to one pixel.
- **Test ID:** SR02 in `tests/age-road.test.mjs`.

## SR03 · Dollar lines

- **Shown as:** the dollar amounts on both Summary charts, and on every chart by year: comparisons, taxes, healthcare, estate, property and loans, plan history and reports.
- **Formula:** the smallest step from 1, 2, 2.5, 5 or 10 times a power of ten that keeps the lines above zero to the chosen number, two for the curve, three for the bars and five for a larger chart. When an amount can be below zero, the step comes from the largest distance from zero in either direction, and the same step continues below zero.
- **Code:** `dollarTicks` and `chartDollars` in `src/ui/projectionView.js`, drawn by `src/ui/dollarAxis.jsx`.
- **Worked example:** a peak of $1,047,153 with two lines uses $500,000 steps, so the chart shows $0.5M and $1.0M. A peak of $7,150,000 uses $2,500,000 steps. A property worth up to $300,000 with a net value as low as −$120,000 and three lines uses $100,000 steps: −$100K, $0, $100K, $200K and $300K.
- **No effect:** a plan with no balance shows no dollar line above zero. A chart with no negative amount keeps the lines it had before December 31, 2026.
- **Tolerance:** exact.
- **Test ID:** SR03 in `tests/age-road.test.mjs`.

## SR04 · Small roads in the spending grid

- **Shown as:** the road in each box on Retirement age & spending. Green runs from the retirement age. Red stripes start at the first age with a shortfall and run to the end.
- **Formula:** place = (age − first age) ÷ (last age − first age) × 100, in percent. The first age is the earliest retirement age in the grid and the last is the plan’s final age. An age outside that span moves to the nearest end.
- **Inputs and units:** whole years of age from the same comparison that writes “Runs short at age 84” in the box.
- **Assumptions:** the road repeats the words in the box and is hidden from screen readers.
- **Code:** `roadShare` in `src/ui/scenarioComparison.js`.
- **Worked example:** the grid starts at 60 and the plan ends at 90. Retiring at 63 starts the green at 3 ÷ 30 = 10%. A shortfall at 84 starts the red at 24 ÷ 30 = 80%.
- **No effect:** a budget that lasts through the final age has no red. When the first and last ages match, the road starts at 0%.
- **Tolerance:** exact.
- **Test ID:** SR04 in `tests/scenario-comparison.test.mjs`.

## SR05 · Share of all account balances

- **Shown as:** the percentage and thin bar beside each account group on Accounts & contributions.
- **Formula:** share = group balance ÷ sum of every account group for the household. Credit card debt is left out of both amounts. For a couple, the total covers shared accounts and both people.
- **Inputs and units:** the balances entered in the plan, in today’s dollars.
- **Assumptions:** percentages use one decimal place at most, so the list can add to slightly more or less than 100%. A share above zero and under 0.1% reads “Less than 0.1%”.
- **Code:** `accountShare` in `src/finance/accountList.js`, formatted by `shareText` in `src/ui/AccountManager.jsx`.
- **Worked example:** $150,000 in a group and $600,000 in all accounts gives 150,000 ÷ 600,000 = 25%.
- **No effect:** an empty group shows no percentage. A plan with no balances shows none at all.
- **Tolerance:** exact before rounding for display.
- **Test ID:** SR05 in `tests/account-list.test.mjs`.

## SR06 · One road for each saved plan

- **Shown as:** the road beside each plan on Manage plans.
- **Formula:** the stretches come from SR01. A stretch starts at (its first age − earliest age) ÷ (latest age + 1 − earliest age) × 100, in percent, and ends at the same formula with its last age + 1. The earliest and latest ages come from all the plans in the list, so the same age lines up from row to row.
- **Inputs and units:** whole years of age for the person whose age appears first in each saved plan.
- **Assumptions:** the road repeats the retirement age and the first year with a shortfall beside it, so screen readers skip it. Archived plans and plans with an entry to correct have no road.
- **Code:** `planRoad` in `src/ui/savedComparison.js`.
- **Worked example:** the plans run from 50 to 74, so each of the 25 years takes 4%. A plan from 60 to 70 that retires at 62 starts at 40%, turns green at 48% and ends at 84%.
- **No effect:** a plan that covers every year has no red. A plan with no everyday budget stays pale after retirement.
- **Tolerance:** exact.
- **Test ID:** SR06 in `tests/age-road.test.mjs`.

## SR07 · Bars for the market tests

- **Shown as:** the bar under each rate in “Would spending less after a bad year help?” on Simulate different markets.
- **Formula:** green = tests that paid every bill ÷ tests run. Gray = unfinished tests ÷ tests run. The rest is striped red.
- **Inputs and units:** the same counts as the printed “8 of 500”.
- **Code:** `SpendingCutResults` in `src/ui/SpendingCutResults.jsx`.
- **Worked example:** 8 of 500 tests is 8 ÷ 500 = 1.6% of the bar.
- **No effect:** when every test finishes, there is no gray.
- **Tolerance:** one screen pixel.
- **Test ID:** SR07 in `tests/summary-decisions.browser.cjs`.

## SR08 · Empty accounts in the portfolio chart

- **Shown as:** the lines and filled areas in Portfolio over time.
- **Rule:** leave an account out of the drawing in a year when its balance is under $0.50 in that year, the year before and the year after. Keep the first and last empty years beside a balance, so the line still falls to $0.
- **Inputs and units:** the year-end balances already in the chart, in the dollars on screen. The amounts beside the chart and the total are untouched.
- **Code:** `hideEmptyAccounts` in `src/ui/projectionView.js`.
- **Worked example:** balances of $40, $0, $0, $0, $25 and $0 draw as 40, 0, nothing, 0, 25 and 0.
- **No effect:** an account with money in every year draws every year.
- **Tolerance:** exact.
- **Test ID:** SR08, “an account that stays at $0 draws no line” in `tests/age-road.test.mjs`.

## SR09 · Amounts on Summary’s closed rows

- **Shown as:** the figures beside “Everyday spending in retirement” and “How expenses are covered” while each section is closed, and yearly spending in Quick edits.
- **Formula:** everyday spending = the yearly amount the plan uses in the first retirement year, at today’s prices. Expenses = spending plus tax for the chosen year, or the amount still needed when that year falls short. In today’s dollars, divide by (1 + inflation) ^ (year − first year).
- **Inputs and units:** the same funding record and spending levels the open sections show, in US dollars.
- **Code:** `firstLifestyle` in `src/finance/lifestyle.js`, `everydayRow` in `src/ui/spendingPreviews.js` and `fundingRow` in `src/ui/fundingModel.js`.
- **Worked example:** a retired plan spends $20,000 a year from cash with no tax. The row reads “$20,000 covered”. If the budget is missing or the calculation is unfinished, it reads “$20,000 needed”. With $50,000 of cash, the third year has $10,000, so the row reads “$10,000 still needed”. At 10% inflation the second year needs $22,000, or $20,000 in today’s dollars.
- **Worked example, later category:** groceries of $2,000 a month and travel of $1,000 a month from 70 make a $36,000 budget. Someone who retires at 60 starts with $24,000, so both places show $24,000.
- **No effect:** before retirement the row asks for a retirement year and shows no amount. Without a budget, the spending row stays hidden.
- **Tolerance:** one cent.
- **Test ID:** SR09 in `tests/summary-rows.test.mjs`. `tests/spending-controls.browser.cjs` compares Quick edits with Summary.

## SR10 · Figures on the section rows

- **Shown as:** the value at the right of each row on the Edit my plan pages, beside the open section’s heading and in Accounts & contributions.
- **Formula:** each value repeats or adds entries from the plan. Nothing is projected.
  - Cash and brokerage accounts = cash + brokerage. Retirement accounts and HSA = one person’s workplace, IRA and HSA balances. Named accounts are counted one by one. A combined balance above $0 counts as one account.
  - Workplace and HSA contributions = 401(k) or similar + employer match + HSA. Additional contributions = traditional IRA + Roth IRA + brokerage, for one person.
  - HSA payments = yearly bills + eligible premiums, for each person who uses an HSA. “Up to” shows that the HSA balance can limit it.
  - Medicare start = the date each person’s Medicare coverage begins in the plan.
  - Counts such as “3 phases”, “2 accounts” or “43 years” = the number of items inside.
- **Other pages:** a row repeats the first or main figure found inside it, in the same dollars. Examples are the portfolio total, the estate amount at the end of the plan, the yearly total for home costs and the first month of loan payments. “Lasted in X of Y” counts the past periods in the test results that paid every bill.
- **Inputs and units:** whole entries in US dollars, at the yearly or opening amount the person typed. Inheritances, credit cards and the Roth cost basis are left out of account totals.
- **Code:** `balancesSummary`, `workplaceSummary`, `additionalSummary`, `hsaPaymentsSummary` and `medicareSummary` in `src/ui/sectionSummaries.js`. `phaseCount` in `src/App.jsx`.
- **Worked example:** a couple shares $10,000 in cash and $300,000 in a brokerage account, so that row reads “$310,000 total” and “2 accounts”. One person has $500,000 in a 401(k) and $90,000 in an IRA, so that person’s row reads “$590,000 total”. They add $15,000, a $6,000 match and $3,000 to an HSA, so contributions read “$24,000 a year”.
- **Worked example, HSA payments:** one person enters $2,000 of bills and $1,000 of premiums. Their partner enters $4,000 but turned HSA payments off. The row reads “Up to $3,000 a year”.
- **No effect:** nothing entered reads “Not entered”, and a named account holding $0 reads “$0 total”. Opening or closing a section changes no entry or result.
- **Tolerance:** exact.
- **Test ID:** SR10 in `tests/section-summaries.test.mjs`.

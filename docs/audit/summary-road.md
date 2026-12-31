# Age road and Summary’s joined charts

Checked on December 31, 2026. These entries cover how the planner draws figures from the projection. Summary, Financial timeline, Portfolio over time, Year by year and Roth conversions share one road, so SR01 and SR02 apply to all five. Portfolio over time also shows the chosen year’s exact portfolio value, the same row total as on Summary and Year by year. They add no projection rule and use no outside source.

## SR01 · Which years are covered

- **Shown as:** the colored road under the age plates, and its spoken description.
- **Formula:** a year is not covered when `isShortfallYear(row, summary)` is true. That is the rule behind the headline and the shortfall alert. Other years are "Before retirement" while the row's phase is `accumulation`, and "Covered" after that. Neighboring years with the same answer form one stretch. When the first stretch that isn't covered runs to the end of the plan, the years left equal the last age minus the first age in that stretch.
- **Inputs and units:** `unmetCashFlow` in the row's own future dollars, `year1Spending` and `totalUnmetCashFlow` from the summary. Ages are whole years.
- **Assumptions:** without an everyday budget the planner can't say a year is covered, so those years carry no label.
- **Code:** `roadStretches` in `src/ui/ageRoad.js`.
- **Worked example:** a plan runs from 60 to 70 with retirement at 62. Bills go unpaid from 67 to 70. The road reads "Before retirement" for 60 to 61, "Covered" for 62 to 66 and "3 more years of expenses to cover" from 67, because 70 − 67 = 3.
- **No effect:** a $1 rounding gap at 66 leaves the road unchanged. A gap at 64 alone that closes at 65 reads "Not covered" with no count.
- **Tolerance:** exact.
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

- **Shown as:** the dollar amounts on both charts.
- **Formula:** the smallest step from 1, 2, 2.5, 5 or 10 times a power of ten that keeps the lines above zero to the chosen number, two for the curve and three for the bars.
- **Code:** `dollarTicks` and `chartDollars` in `src/ui/projectionView.js`.
- **Worked example:** a peak of $1,047,153 with two lines uses $500,000 steps, so the chart shows $0.5M and $1.0M. A peak of $7,150,000 uses $2,500,000 steps.
- **No effect:** a plan with no balance shows no dollar line above zero.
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

# Household cash flow, assets and reports

**Three examples failed.** Review the valuation of a couple's traditional IRAs after a loss, the handling of a total investment loss in the annual return field and the distribution factor for a young beneficiary.

Reviewed December 29, 2026 Eastern time. The [independent tests](../../tests/audit-household.test.mjs) use 2026 fictional plans with zero other flows unless specified. Ordinary retirement begins in January at age 60. Annual net cash flow precedes growth and closing contributions. Dollar outputs use whole-dollar rounding. Compare unrounded amounts to half a cent, and ratios to 1e-12. The aggregate checks below allow separately rounded rows.

## Findings requiring review

### HH08 · High · Projected estate can meet a goal incorrectly

Two living spouses each start with $100,000 in traditional IRAs, one with $100,000 of nondeductible basis and one with none. Both lose 50% before valuation. At the selected 22% exit rate, the taxable balance is $0 for the first owner and $50,000 for the second. Estimated deferred tax should be **$11,000**, leaving **$89,000**. The planner reports no tax and $100,000 available, incorrectly meeting a $95,000 goal. Reversing the owners produces the same error. With $50,000 of basis for each owner, no tax is appropriate under this assumption.

The [2026 Form 8606 instructions](https://www.irs.gov/instructions/i8606) under “More than one Form 8606 required” keep owners separate. This example tests the planner's assumed exit tax, without a spousal rollover or a forecast of actual beneficiary tax. In [simulateCouple](../../src/finance/engine.js), the annual row combines basis and balances across people. [afterTaxWealth](../../src/finance/accountRules.js) floors the difference after combining them. Store each owner's balance and remaining basis, apply the floor per owner, then add. Recheck [estateReport](../../src/finance/estate.js), its downside scenario and all rankings that use this valuation.

### HH10 · Medium · Identical full-loss stress settings give different balances

In [Weak markets](../../src/ui/stressModel.js), enter −100% for the annual return, with $15,000 invested, a 1% fee and $10,000 in cash earning 2%. Both household types should have $10,200. Individual mode gives **$10,349**, a $149 overstatement. Couple mode gives $10,200. [sanitizeEngineInputs](../../src/finance/engine.js) silently sets individual returns below −99% to −99%, leaving $148.50 invested after fees. Honor the accepted loss in both engines, keeping price deflators positive. Check related caps on cash and pre-retirement returns. The first-year override is a separate control.

## Worked examples that passed

| ID | Location and rule | Inputs and independent expectation |
| --- | --- | --- |
| HH01 | engine.js, retirementReport.js and reportView.js. Increase spending by inflation each year. Closing cash equals opening less spending, then interest. Deflate flows from the opening year and closing balances through year end. | $120,000 cash, 1% interest and $12,000 spending rising 5%. The 2026–28 closes are $109,080, $97,445 and $85,057. First withdrawal rate is 10%. Checked single and joint projections, settings import, chart data and CSV. The browser test covers the single household. |
| HH02 | engine.js and household.js. With zero returns, add allocated wages, other income and workplace deposits, subtract expenses and tax, and add back unmet costs. Transfers cancel. | 96 plans with and without pay, pension, assets, midyear retirement and a spouse. Each of 960 years reconciled within $2 for rounded endpoints, income and gaps. Five account balances and withdrawal sources reconciled within $3. The control with no income or assets and $10,000 working costs leaves zero and $10,000 unmet. Tax and income in this identity are observed components, checked separately in TX. |
| HH03 | propertyDebt.js and loanSchedule.js. Determine payment by independently solving for zero final principal using monthly interest on outstanding debt. | [CFPB fixed-rate example](https://www.consumerfinance.gov/ask-cfpb/how-do-mortgage-lenders-calculate-monthly-payments-en-1965/) gives about $477 per month for $100,000 at 4% over 360 months. Compared each closing balance on four schedules, including 0% and a one-month term. |
| HH04 | propertyDebtYear and annualSchedule. A January purchase uses price less borrowing. A January sale pays charges and the loan before deposit. | $100,000 home, $60,000 loan, $40,000 down, $18,000 rent, $3,000 costs, $12,000 principal. From $100,000 cash, $63,000 remains. Next January $110,000 × 95% less $48,000 adds $56,500 once. |
| HH05 | household.js and schedule.js. Prorate pension and part-time work by active months. Net annual obligations and spread undated recurring bills over the year. | July start, $2,400 annual pension, $1,200 part-time pay for 24 months, $12,000 annual expenses and $800 September bill. First year pension $1,200, gross work $600, spending $6,800. Three-year gap about $22,584 allowing $2 rounding. Monthly liquidity is approximate. |
| HH06 | engine.js, inheritances.js and fundingStatus.js. Subtract card debt once and protect the configured reserve until released. | $10,000 cash less $4,000 debt, plus a 25% share of $40,000 on January 1. With $12,000 costs and $5,000 protected, the gap is $1,000. Releasing the reserve closes it. January 2 funds arrive after the year's withdrawals under the model and leave $11,000 unmet. |
| HH07 | estate.js. Subtract deferred tax, add equity, subtract fixed and percentage costs and then gifts before allocating shares. | $50,000 cash and $50,000 workplace plan with 20% exit tax, $110,000 closing home, $11,000 costs plus 2%, $5,500 gift. Available $179,500, 40% allocation $71,800. A 20% investment shock leaves $171,660. Divide by 1.10 for opening purchasing power. |
| HH09 | engine.js and schedule.js. A conversion moves value between accounts. Apply annual growth then fee once. | $15,000 invested including a $4,000 conversion, $10,000 cash at 2%, 1% fee. At 0% return the close is $10,200 + $14,850. Also checked +10%, −50% and −99%. |

Primary external sources above were checked on the review date. The remaining expectations use arithmetic and the [household conventions](../HOUSEHOLD_RULES.md). [CFPB amortization](https://www.consumerfinance.gov/ask-cfpb/how-does-paying-down-a-mortgage-work-en-1943/) describes payment allocation. The planner assumes new line-of-credit draws are spent immediately outside the budget. That assumption is disclosed in PropertyDebt.jsx. These cases do not independently price special loan contracts, individual estate taxes, probate costs or a partial year's daily liquidity.

## HH01 · Year-end purchasing power

Reviewed December 30, 2026. The price date follows the planner’s [report convention](../../src/ui/retirementReport.js) and the December 29 [H04 checks](workflows-followup.md). [Summary](../../src/App.jsx) uses the first and last calendar years in the projection. For a couple this includes years with one survivor. The opening year is the base for annual costs. A closing balance includes another year of inflation.

For constant annual inflation `i` as a decimal, the price of $1 at the end is `(1 + i) ^ (last year − first year + 1)`. Divide the projected closing US dollars by that full factor. Round only for display. The headline switches between future and today's dollars. The explanation always compares both. It appears when the future balance exceeds the opening total.

The original 2026–2061 example used 35 periods in the explanation and 36 in the headline. At 2.5%, $986,273 divided by 1.025 to the 36th power is $405,450.64. Expect $405,451, or $405K, and $2.43 for the price of $1. The former $416K used opening prices for the final year. The offline design example covers 2027–2065. At 3% for 39 years, $1 becomes $3.17.

The [HH01 browser regression](../../tests/summary-charts.browser.cjs) starts a qualified Roth account at $101,000 in 2026. Spend $1,000 before 10% growth. With no other flows, tax or fees, the first close is $110,000. At 10% inflation expect $100,000 at today's prices. At 0% expect $110,000 in both views. For the surviving spouse a second year costs $1,100 and closes at $119,790. Dividing by 1.21 gives $99,000. Require exact displayed strings in both settings, with prices rounded to cents, details to dollars and these compact balances to the nearest thousand.

## Distribution tables and numerical methods

These [additional checks](../../tests/audit-methods.test.mjs) cover the 2026 distribution year and the planner's internal numerical conventions.

### M02 · Medium · Required withdrawal understated for a young beneficiary

For a 10-year-old nonspouse beneficiary under the ten-year rule, assume a $749,000 inherited IRA, the owner's death in 2025 after required distributions began, and a first distribution in 2026. [IRS Publication 590-B, Appendix B, Table I](https://www.irs.gov/publications/p590b) gives 74.9 years. The expected withdrawal is $10,000. The planner uses 75 years and shows **$9,987**, about $13 below the required amount. This is a direct test of the distribution helper. Eligibility and the applicable election must be established separately.

In [engine.js](../../src/finance/engine.js), `singleLifeDivisor` extrapolates from age 18. Add the published factors below 18. Comparing every age from 0 to 120 against the IRS table found differences at ages 0–15. Ages 16 and 17 happen to agree. Confirm ages supported in each user workflow.

| ID | What was checked | Evidence and limits |
| --- | --- | --- |
| M01 | [Single](../../src/finance/engine.js) and [joint](../../src/finance/jointLife.js) denominators. Compare each owner age 72–120 to each spouse aged 20 through owner age minus 11. | All 103 single factors at ages 18–120 and 3,234 joint cells matched IRS Tables I and II at published precision. The age 75/64 example is 25.3. For future regression checks, multiply each factor in tenths by its one-based column number, then sum by row. Weight Table I by age plus one. The tests retain those independent totals. Repeat a full cell comparison when reviewing sources. A matching total alone cannot rule out offsetting changes. |
| M03 | [Fixed amortization payments](../../src/finance/engine.js) and [isolation of scheduled payments](../../src/finance/policy.js) | [IRS payment guidance, fixed amortization example](https://www.irs.gov/retirement-plans/substantially-equal-periodic-payments) uses $400,000, age 50, 36.2 years and 4%, giving $21,102 rounded. With $362,000 at 0%, $10,000 a year, $9,000 expenses and no tax, assets end at $353,000 then $344,000. No certification of contract terms or date-specific modification rules. |
| M04 | [Withdrawal gross-up](../../src/finance/numerics.js) solves for tax on withdrawals covering spending and tax | At an artificial flat rate r, $13,000 of spending requires tax of $13,000 × r ÷ (1 − r). Five rates from 0% to 80% agree within $0.0001. A nonfinite tax trial fails. This tests the solver separately from statutory rates. |
| M05 | [Coverage pricing](../../src/finance/coverageSolve.js) reconciles recomputed assistance and surcharges | With a fixed $1,000 surcharge, test a single $1,200 credit, two consistent credits ($0 and $4,000, select the larger), and an alternating rule with no solution. The last correctly stays unresolved. These artificial examples do not prove convergence on every household. |

## HH11 · Matching households in both projections

Checked December 31, 2026. The [engine](../../src/finance/engine.js) projects one person with `simulate` and a couple with `simulateCouple`. A couple whose second person has no income or accounts should match one person who files jointly with a household of two. Seven fictional plans cover workplace accounts, Roth conversions, a pension, required withdrawals, part-time work, working years and HSA payments.

- Expected: every year has the same balances, spending, Social Security, pension, income tax, income for Medicare, conversions, required withdrawals and medical costs. Tolerance is $2.
- Left out: inherited accounts. A couple records the owner of each account, so an unassigned account in a single plan has no equal.
- This check finds a rule changed in only one projection. It can't show that a shared rule is right, so it adds to the independent examples above. No calculation changed.

# Household cash flow and benefit assumptions

The planner starts on January 1 of the selected year. Enter balances at that date and ages attained during that year. A person's planning age sets the projection horizon. Only an explicit death date changes who is alive. Couple projections end after the last survivor's final year.

## Wages and savings

The current working budget has two modes.

* **Specified savings** applies when living costs while working are blank. The calculator assigns available wages to payroll tax, employee contributions, additional savings, income tax, debt and scheduled bills. After the first retirement, remaining wages can fund modeled household costs up to a user-specified cap. Unassigned wages are assumed spent elsewhere. The estimate is conditional on the affordability of living costs.
* **Full budget** applies when an annual amount is entered, including zero. Working living expenses include working healthcare and exclude separately scheduled bills. The model automatically invests net surplus. Household retirement expenses replace working expenses at the first retirement. Pre-Medicare and Medicare costs start with each person's own retirement.

Older saved plans without a working-budget version can compare the previous salary-surplus rule to the updated rule and confirm the change. The preview compares salary policies using the current engine in both cases. Other fixes, such as debt interest, dated costs and contributions, affect both previews.

Accumulation rows report salary income tax separately from incremental tax on investment, pension and retirement income. Wages routed to those rows are after salary tax. Retirement rows include the full income tax and allocated salary before that income tax. Both deduct payroll tax and employee contributions. The cash budget shows gross pay and the details behind the allocated amount. Employer match is a deposit, never a reduction in take-home pay.

The calculator pays opening card debt from cash and brokerage first. Any remaining principal accrues interest. Payments are charged once, using available wages, income and eligible withdrawals. Outstanding balances remain liabilities. Repeated attempts to pay a missed installment do not create new shortfalls. Additional interest and newly missed principal can create new shortfalls.

## Monthly eligibility

A year of part-time work means 12 months starting in the retirement month. A pension starting at retirement age begins in the retirement month. If commencement is in another year, the annual estimate assumes January. The cash-flow solver nets annual amounts. The monthly view allocates annual results and cannot verify daily liquidity.

* The [retirement eligibility rule](https://www.ssa.gov/benefits/retirement/planner/agereduction.html) requires a full month at age 62. The age-62 default uses the month after the birthday. Enter an earlier eligible month when appropriate.
* The [spouse supplement](https://www.ssa.gov/oact/quickcalc/spouse.html) is based on the excess of half the worker's full benefit over the spouse's own full benefit. Both claims must be active. The [early-claim reduction](https://secure.ssa.gov/apps10/poms.nsf/lnx/0300615201) is applied separately to that excess. The calculation assumes ordinary spousal eligibility. Disable it for an ineligible spouse or an estimate already including the supplement.
* [Survivor eligibility](https://www.ssa.gov/survivor/eligibility) is modeled for ordinary nondisabled survivors aged 60 and up. An SSA amount is an annual total at the selected survivor claim date. The fallback approximates [age reductions](https://www.ssa.gov/survivor/amount) and the [early-worker benefit limit](https://secure.ssa.gov/apps10/poms.nsf/lnx/0300615320). Confirm with SSA for disability, dependents, prior withholding, family maximums, delayed credits or overlapping claims. Recurring worker benefits end before the month of death. Survivor benefits can begin in the death month.
* Retirement-account transfers occur at the next year boundary. Assets without a confirmed own-account transfer are set aside from then on. The terminal balance is an annual estimate and excludes estate settlement, probate and inheritance tax calculations.
* Each person's [Medicare start date limits HSA contribution months](https://www.irs.gov/publications/p969). Recurring classified expenses end at death. HSA reimbursement for previously incurred expenses needs separate documentation and is outside this recurring-cost model.
* Marketplace premiums and benchmark amounts are annual prices. Enter the primary person's share of both prices. The model uses only each person's covered months, sharing one expected contribution each month. Coverage month caps can apply to one selected year or recur. This is an approximation when plan and benchmark shares differ. State-program eligibility requires separate review.
* [Medicare surcharges](https://secure.ssa.gov/poms.nsf/links/0601101020) use the filing status associated with the income record, normally two years earlier. Enter confirmed historical or approved adjustment amounts and filing statuses where available. Missing lookback income falls back to an estimate using the current year's income.

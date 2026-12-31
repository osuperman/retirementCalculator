# Tax and survivor checks after correction

Reviewed December 29, 2026 Eastern time (December 30 UTC). The four [original tax and benefit discrepancies](tax.md) were reproduced, corrected and retested. The expanded survivor check identified a separate senior deduction error. Its correction is included here.

[Independent cases TX01–TX16](../../tests/audit-tax-independent.test.mjs) passed in 29 executions. The seven targeted suites passed all 101 tests without skips or TODOs. The figures here come from fictional plans on the local checkout. The tax examples use annual US dollars and tolerate half a cent for numerical noise unless a result is stored as a whole dollar, in which case the rounded amount must match exactly. All cited references were checked on the review date.

## Calculation register changes

| Check and code | Before correction | Independent result and retest |
| --- | --- | --- |
| TX05 · [nyStateTax](../../src/finance/engine.js) | New York tax was $2,605,218 for a single filer with $25,010,000 adjusted gross income in 2026. The model incorrectly phased in the last rate. | $25,002,000 after the standard deduction × 10.9% = **$2,725,218**. Both schedules pass at $1 below, at and $1 above the $25 million limit. The scheduled 2033 reversion also passes. See [IT-201-I worksheets 6 and 11](https://www.tax.ny.gov/forms/html-instructions/2026/it/it201i-2026.htm) and [New York’s rate schedule assumptions](https://www.tax.ny.gov/data/stats/ter/fiscal-year27/personal-income-tax.htm). |
| TX07 · [simulateCouple](../../src/finance/engine.js) | A qualifying survivor earning $240,000 in 2026 incurred $14,919 payroll tax under the joint threshold. | Individual threshold of $200,000 adds 0.9% × $40,000 = $360. **$15,279** passes with either spouse working. The joint threshold remains in the year of death. See [IRS Additional Medicare Tax](https://www.irs.gov/businesses/small-businesses-self-employed/questions-and-answers-for-the-additional-medicare-tax). |
| TX11 · [marriedBenefits](../../src/finance/household.js), [socialSecurityTest and socialSecurityCredit](../../src/finance/policy.js) | $100,000 in wages left a couple with $12,000 in benefits despite deductions larger than the family benefit. | ($100,000 − $24,480) ÷ 2 = $37,760 of deductions versus $30,000 of benefits on one worker’s record. **$0 paid**. At $24,480 wages the household retains $30,000. See [SSA annual thresholds](https://www.ssa.gov/oact/cola/rtea.html). |
| TX14 · [getContributionLimits and fundPersonContributions](../../src/finance/engine.js) | A 60-year-old earning $360,000 in 2026 with no employee deferral could receive an $80,000 employer-only deposit. | **$72,000** maximum. Subtract ordinary elective deferrals from the annual additions limit. Keep age-based catch-ups specific to the employee. With $35,750 of deferrals the employer room is $47,500. Checks include individual and joint plans, partial and unused catch-ups and an unaffected $1,000 employer deposit. See [IRS annual additions](https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-401k-and-profit-sharing-plan-contribution-limits). |
| TX16 · [totalTax and simulateCouple](../../src/finance/engine.js) | With qualifying survivor status, 2027 federal tax on $90,600 of adjusted gross income was $5,452. The model used the $150,000 joint phase-out threshold. | Senior deduction is $6,000 − 6% × ($90,600 − $75,000) = $5,064. Joint rate schedule and deductions of $33,200 and $1,700 yield $50,636 taxable. $2,560 + 12% × $25,036 = **$5,564.32**, an increase of $112.32 in either order. See [IRS Publication 501](https://www.irs.gov/publications/p501), [Schedule 1-A, lines 38–43](https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf) and [2027 rates and deductions](https://www.irs.gov/pub/irs-drop/rp-26-35.pdf). |

### TX11 · Where the earnings deductions go

Apply [the supporting worker’s deduction](https://secure.ssa.gov/apps10/poms.nsf/lnx/0302501095) to each month’s own and spousal checks, then apply the other worker’s excess to that person’s remaining benefits. A spouse’s separate earnings record is protected from the first worker’s deduction. The monthly calculation feeds [the cash budget](../../src/finance/schedule.js).

- $27,480 of 2026 wages leaves $1,000 of the first $2,500 family check. Split the remainder two to one before administrative rounding, capped by each actual entitlement. The other eleven payments total $27,500. See [SSA partial benefits](https://secure.ssa.gov/poms.nsf/links/0302501110).
- Both spouses aged 64 and both working receive $26,400 before deductions. Apply $2,200 to the family and $700 to the spouse’s remaining checks. The household receives $23,500. With $100,000 earnings on one record and $6,000 of independent retirement income on the other, $6,000 remains. See [SSA dual entitlement](https://secure.ssa.gov/apps10/poms.nsf/lnx/0302501150).
- A July claim after a high-earning first half still pays $16,000 when the supplied monthly wage history shows no later pay. Two family checks withheld at age 64 reduce the worker’s original 48-month early-claim reduction to 46 months at age 67. The resulting annual benefit rises from $18,000 to $18,200. See [SSA monthly rules](https://secure.ssa.gov/apps10/poms.nsf/lnx/0302501021) and [crediting months](https://secure.ssa.gov/apps10/poms.nsf/lnx/0300615482).

### TX15 · Independent survivor ledger in both death orders

Both spouses turn 68 in 2026, claimed at full retirement age, and have no expenses or growth in this isolation test. The first to die has $36,000 annual Social Security and a $24,000 pension with a contractual 50% survivor share. The survivor has a $12,000 own benefit, an explicit $36,000 survivor estimate and a $48,000 pension. The model uses [the excess spousal benefit](https://www.ssa.gov/oact/quickcalc/spouse.html), ends worker benefits [before the death month](https://www.ssa.gov/pubs/EN-05-10077.pdf) and pays the difference needed for the [surviving spouse’s total](https://www.ssa.gov/survivor/amount). The pension agreement in this example pays the full amount through the month of death. Previously the monthly budget spread the differing pension payments evenly across the year.

| Months | Worker benefit | Survivor’s own plus supplement | Pensions | Total per month |
| --- | ---: | ---: | ---: | ---: |
| January–May 2026 | $3,000 | $1,000 + $500 | $6,000 | $10,500 |
| June 2026, month of death | $0 | $1,000 + $2,000 | $6,000 | $9,000 |
| July–December 2026 and all of 2027 | $0 | $1,000 + $2,000 | $5,000 | $8,000 |

The [Social Security worksheet](https://www.irs.gov/publications/p915) reaches the 85% cap. Both pensions are assumed to qualify for [New York’s public pension exclusion](https://www.tax.ny.gov/forms/html-instructions/2026/it/it201i-2026.htm). The [2026 joint schedule](https://www.irs.gov/pub/irs-drop/rp-25-32.pdf) gives $6,161 tax on $55,475 taxable income. The ordinary single survivor in 2027 owes $9,245.42 on $66,836. The qualifying alternative is checked separately in TX16.

| Year | Social Security | Pension | Adjusted gross income | Ending cash | Ending portfolio |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2026 | $43,500 | $66,000 | $102,975 | $103,339 | $313,339 |
| 2027 | $36,000 | $60,000 | $90,600 | $190,094 | $400,094 |

[transferSpousalAccounts](../../src/finance/policy.js) puts a $50,000 workplace plan and $25,000 IRA with the surviving spouse’s $8,000 IRA at the next year boundary. The $83,000 account retains $8,000 combined basis. Roth and HSA balances remain $12,000 and $15,000. The brokerage account retains its $100,000 value. Its basis rises from $40,000 to $70,000 when the inherited half is valued at $50,000. With a zero adjustment the basis stays $40,000 and total wealth stays the same. See [IRS retirement rollovers](https://www.irs.gov/publications/p575), [spousal IRA elections](https://www.irs.gov/publications/p590b), [HSA beneficiaries](https://www.irs.gov/publications/p969) and [qualified joint interests](https://www.irs.gov/publications/p551).

### TX14 · Combined limit and Roth designation

The [IRS eligibility analysis](https://www.irs.gov/retirement-plans/issue-snapshot-401k-plan-catch-up-contribution-eligibility) recognizes either the elective deferral limit or the annual additions limit as a trigger for an eligible employee catch-up. Use the dated limits in [Notice 2025-67](https://www.irs.gov/pub/irs-drop/n-25-67.pdf) and the [Roth catch-up rules](https://www.irs.gov/irb/2025-40_IRB). A 60-year-old with $200,000 prior wages, $360,000 current pay, $65,000 in permitted employer deposits and $12,000 of employee deferrals has $7,000 ordinary deferral room. The remaining $5,000 is an employee Roth catch-up where available. A first implementation capped that employer deposit at $60,000. The expanded checks caught this, and the corrected model gives $72,000 pre-tax and $5,000 Roth for each worker. Specific employer formulas and plan restrictions still require the plan documents.

### TX17 · When pay and benefits overlap

Added December 31, 2026. [paidWhileOnBenefits](../../src/finance/policy.js) decides whether to show the alert that pay can lower Social Security. It returns yes or no and changes no projected figure. The alert had appeared when work ended before benefits began. It was missing in the year a worker turned 67 and for a worker with only a spousal benefit.

Show the alert when at least one month has both pay and a benefit, before the month of full retirement age and before death. Under [20 CFR 404.430](https://www.ecfr.gov/current/title-20/section-404.430), the earnings limit covers only months before full retirement age. [20 CFR 404.409](https://www.ecfr.gov/current/title-20/section-404.409) sets that age at 66 years and 10 months for a 1959 birth. Both were checked on December 31, 2026.

- **Pay:** Salary runs from the start of the plan until the retirement month. Part-time pay then runs for the entered years. The projection spreads it over all of its last calendar year, so the alert does too.
- **Benefits:** Use the claim month for a person's own benefit. A spousal benefit starts when both people have claimed and ends when the other person dies. A survivor benefit starts at the latest of that death, the 60th birthday month and the chosen survivor start.

| Plan starting in 2026 | Overlap worked out by hand | Alert |
| --- | --- | --- |
| Stops work at 62, benefits at 67 | None. Work ends five years earlier | No |
| Stops work and starts benefits in the same July | None | No |
| Benefits start in June, work stops in July | June | Yes |
| Age 67, born December 1959, still working with benefits | Full retirement age is October 2026. January to September overlap | Yes |
| Age 67, born January 1959, still working with benefits | Full retirement age was November 2025 | No |
| Works until 2029 with no benefit of their own. Spouse claims in 2026 | 2026 to 2028 | Yes |
| Same couple, but the spouse claims in 2029 | None | No |
| Survivor benefit entered as $0 | No benefit to lower | No |

Each result must match exactly. [The alert tests](../../tests/review-routing.test.mjs) named “the Social Security pay alert” contain these cases. They also compare the alert with whether very high pay changes the projected benefit, which checks agreement with the projection rather than the law. Entering pay by month or confirming that pay is even clears the alert. It does not test whether pay is above the annual limit, so it can appear when pay is too low to reduce a benefit.

## Additional local cross-check

The December 22 local grid at `audit-2026-12-22.local/tax/grid.mjs` ran against the updated engine. All 56,700 points matched. The 2026 and 2027 runs each compared 18,900 combined federal, investment and New York tax results to one cent. The 2033 run compared 18,900 New York results to one dollar. The largest observed difference was below $0.000000001 and consistent with floating-point arithmetic. The 2033 component counters are unused in this script. Only the state-tax difference is meaningful for that year.

The grid is a supplemental local check. It stops below the $25 million cutoff and has no qualifying-survivor switch. It does not independently detect TX05 or TX16. Its formulas share several assumptions with the application. The repository tests retain the separate statutory examples.

## Boundaries

These are planning estimates by month of entitlement. Actual check dates, agency rounding, later reconciliations, prior auxiliary withholding, family maximums, minor children, disability and unusual pension terms require case-specific information. The model assumes a confirmed spousal rollover and an entered ownership share. The next-year transfer and basis convention can differ from an actual midyear valuation or sale. Qualifying survivor status must be confirmed separately. No live records or individual entitlements were reviewed.

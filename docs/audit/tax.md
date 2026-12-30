# Taxes, Social Security and retirement account rules

**Hold release.** Four independent examples failed. One could overstate a couple’s Social Security by $12,000 in a year. The largest dollar error arose in a deliberately extreme New York tax case.

Reviewed December 29, 2026 Eastern time (December 30 UTC), against b475ed0 with local changes. All inputs are fictional. Run `node --test --test-reporter=spec tests/audit-tax-independent.test.mjs`. The [test file](../../tests/audit-tax-independent.test.mjs) uses published dollar amounts and worked examples as expected results. Of 19 tests, 15 passed and four failed their assertions under TODO. Node alone returns success with those TODOs. Keep them in the release check until the underlying calculations are corrected and the markers removed. No production calculations were changed.

## Four corrections for review

### TX11 • High • A worker’s wages can reduce the spouse’s benefits

In 2026 a 64-year-old worker who claimed at 63 earns $100,000 evenly over the year. A $24,000 annual benefit at full retirement age becomes $18,000 after the early claim. The 68-year-old spouse has no separate benefit and receives up to $12,000 on that worker’s record. Both claimed before 2026.

The [SSA earnings test](https://www.ssa.gov/oact/cola/rtea.html) gives a deduction of ($100,000 − $24,480) ÷ 2 = $37,760. Under [SSA POMS RS 02501.095](https://secure.ssa.gov/apps10/poms.nsf/lnx/0302501095), this exhausts the $30,000 family benefit. **Expected $0. Projected $12,000.** The model also reports $10,200 of taxable benefits and adds $10,776 to cash after taxes in this example. TX10 confirms ordinary payment of $30,000 at $24,480 wages.

In [household.js](../../src/finance/household.js), `marriedBenefits` applies the person’s earnings test separately. Charge excess earnings to the benefits payable on that worker’s record, respecting months of entitlement and the spouse’s separate benefits. Recheck later benefit adjustments and the [two-record rules](https://secure.ssa.gov/apps10/poms.nsf/lnx/0302501150).

### TX05 • High dollar impact, rare • New York’s highest rate

For a single filer with $25,010,000 of New York adjusted gross income in 2026, subtract the $8,000 standard deduction. [IT-201-I, worksheet 11](https://www.tax.ny.gov/forms/html-instructions/2026/it/it201i-2026.htm) applies 10.9% to all $25,002,000. **Expected $2,725,218. Projected $2,605,218. Understated by $120,000.**

In [engine.js](../../src/finance/engine.js), `nyTaxBenefitRecapture` phases in the last step over $50,000. Apply worksheets 6 and 11 directly above $25 million of adjusted gross income for applicable years. Check both filing statuses and the dollar on either side of the cutoff. This matters for unusually large gains or income.

### TX07 • Moderate • Payroll tax after a spouse dies

After a spouse dies in 2025, the surviving worker qualifies for qualifying surviving spouse status and earns $240,000 in 2026. [IRS Additional Medicare Tax thresholds](https://www.irs.gov/businesses/small-businesses-self-employed/questions-and-answers-for-the-additional-medicare-tax) require $360 on the $40,000 above $200,000. Add $11,439 Social Security and $3,480 regular Medicare tax. **Expected $15,279. Projected $14,919. Understated by $360.**

In `engine.js`, `simulateCouple` reuses the joint income tax status for payroll tax. Determine the Additional Medicare threshold separately in both working and retirement years. Keep the actual joint-return rule in the year of death.

### TX14 • Moderate • Employer contributions can exceed the annual limit

An employee aged 60 earning $360,000 in 2026 requests no elective deferral and enters $80,000 of employer contributions. The [IRS overall limit](https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-401k-and-profit-sharing-plan-contribution-limits) is $72,000 before eligible employee catch-ups. **Expected at most $72,000. Projected $80,000. The year-end account is $8,000 too high even before future returns.**

In `engine.js`, `getContributionLimits` adds the entire catch-up allowance to the total used by `fundPersonContributions`. Keep the base annual limit separate. Exclude only actual qualifying employee catch-ups when checking combined contributions. Also check plan terms and compensation limits.

## Calculation register and independent checks

IDs match the automated tests. Amounts are annual nominal US dollars. Use half a cent to distinguish arithmetic errors from floating point noise, exact table factors and whole-dollar limits, and $1 for two New York rate schedule examples where published bases are rounded. Dates below identify the tax or benefit year. Sources were consulted on the review date above.

| ID and code | Independent method and result | Evidence |
| --- | --- | --- |
| TX01 · engine.js · fedOrdinaryTax, totalTax, fedLtcgTax | Check all six ordinary rate boundaries at −$1, $0 and +$1 for both filing statuses, before and after the standard deduction. For 2026 single, $50,401 taxable gives $5,800 + 22¢. Stack gains across both capital gain cutoffs. | Passed for 2025–27. IRS rate tables 1 and 3 and maximum capital gains amounts in [2025](https://www.irs.gov/pub/irs-drop/rp-24-40.pdf), [2026 including revised 2025 deduction](https://www.irs.gov/pub/irs-drop/rp-25-32.pdf) and [2027](https://www.irs.gov/pub/irs-drop/rp-26-35.pdf). |
| TX02 · engine.js · totalTax | In 2026, $100,000 income at 65, single, less $16,100, $2,050 and $4,500 leaves $77,350 taxable. Federal ordinary tax is $11,729. Joint example and unused deduction checked separately. | Passed examples. [Schedule 1-A, Part V](https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf) and 2026 tables above. |
| TX03 · engine.js · totalTax | 3.8% of the smaller of net investment income and excess modified adjusted gross income. $10,000 excess with $20,000 investment income gives $380. | Passed four examples. [IRS Topic 559](https://www.irs.gov/taxtopics/tc559). |
| TX04–05 · engine.js · nyStateTax | For 2026 single with $160,000 adjusted gross income, 5.9% of $152,000 gives $8,968. | Mixed. [IT-201-I line 39 and worksheets 1, 6, 7, 11](https://www.tax.ny.gov/forms/html-instructions/2026/it/it201i-2026.htm). |
| TX06–07 · engine.js · employeeFica, simulate, simulateCouple | 6.2% up to the annual wage base plus 1.45% on all covered pay and 0.9% over the applicable threshold. $300,000 single in 2026 gives $16,689. | 2025–27 base tests passed. Survivor failed. [SSA wage bases](https://www.ssa.gov/oact/cola/cbb.html), [IRS Topic 751](https://www.irs.gov/taxtopics/tc751) and TX07. |
| TX08 · engine.js · taxableSocialSecurity | Single, $20,000 benefits and $26,000 other income. Half of the first $9,000 plus 85% of $2,000 gives $6,200 taxable. | Passed selected single and joint boundaries and cap. [IRS Pub. 915, worksheet 1](https://www.irs.gov/publications/p915). |
| TX09–11 · engine.js · adjustedSocialSecurityBenefit, policy.js · socialSecurityPaid, household.js · marriedBenefits | Adjust $24,000 at age 67 to $16,800 at 62 and $29,760 at 70. Test $1 offsets in deductions before and during the full retirement age year. | Worker examples passed. Family test failed. [SSA age reductions](https://www.ssa.gov/oact/quickcalc/earlyretire.html), [delayed credits](https://www.ssa.gov/benefits/retirement/planner/delayret.html), 2025–27 earnings tests and TX11. |
| TX12 · engine.js · rmdDivisor, inheritedRmdRequirement, simulate | Prior December 31 IRA value of $265,000 at age 73 gives $10,000 using 26.5. Test every uniform divisor age 72–120 and selected beneficiary factors and deadlines. | Passed samples. [IRS Pub. 590-B, Appendix B, Tables I and III](https://www.irs.gov/publications/p590b), [T.D. 10001](https://www.irs.gov/irb/2024-33_IRB). |
| TX13–14 · engine.js · getContributionLimits, policy.js · catchupSplit, accountRules.js · extraSaving, schedule.js · charitableGift | 2026 age 60 regular deferral of $24,500 plus $11,250. At age 50, $4,000 traditional IRA leaves $4,600 Roth room if eligible. Check prior-wage threshold, family and individual HSA caps and gift limits. | Published limits sampled for 2025–27. Employer-only case failed. IRS Notices [2025-67](https://www.irs.gov/pub/irs-drop/n-25-67.pdf) and [2026-66](https://www.irs.gov/pub/irs-drop/n-26-66.pdf). HSA limits in [2025](https://www.irs.gov/pub/irs-drop/rp-24-25.pdf), [2026](https://www.irs.gov/pub/irs-drop/rp-25-19.pdf) and [2027](https://www.irs.gov/pub/irs-drop/rp-26-24.pdf). |

## Remaining uncertainty

These checks cover selected formulas and complete projections for the four plan examples TX06, TX07, TX11 and TX14. TX05 is a direct state-tax function check. They do not certify a full tax return. Further review is needed for beneficiary elections, joint life table coverage, pre-1950 cohorts and 1959 transition guidance, partial months, survivor and dual-entitlement interactions, state exclusions and move years, real plan restrictions, alternative minimum tax and future indexing. The single-life helper extrapolates below age 18 and the required-age helper uses 72 even for historical cohorts subject to age 70½. Assess historical inputs before relying on those cases. Refresh indexed values before using 2028 as a published year.

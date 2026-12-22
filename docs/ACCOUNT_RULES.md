# Account and annual rule checks

The projection uses the scenario's tax year. Values beyond 2027 are planning assumptions. Change each dated table and its boundary tests together. Verify the authority for each new year before replacing an estimate.

| Rule | Reference | Test |
|---|---|---|
| 2027 federal ordinary income, long-term gain bands, standard and age-based deductions | [IRS Revenue Procedure 2026-35](https://www.irs.gov/pub/irs-drop/rp-26-35.pdf) | Single standard deduction $16,600 even if plan inflation is zero |
| Employer and IRA limits, mandatory Roth earnings threshold, charitable IRA gifts | [IRS Notice 2026-66](https://www.irs.gov/pub/irs-drop/n-26-66.pdf) | Age 61 employee deferral $37,250 including catch-up, qualifying charitable limit $114,000 |
| HSA limits | [IRS Revenue Procedure 2026-24](https://www.irs.gov/pub/irs-drop/rp-26-24.pdf) | $4,500 self-only and $9,000 family before catch-up |
| Marketplace contribution percentages | [IRS Bulletin 2026-31](https://www.irs.gov/irb/2026-31_irb) | 10.22% at exactly 400% of the applicable poverty guideline |
| Medicare surcharges | [SSA HI 01101.020](https://secure.ssa.gov/poms.nsf/links/0601101020) and [CMS base premiums](https://www.cms.gov/newsroom/fact-sheets/2027-medicare-parts-b-premiums-deductibles) | First single surcharge above $112,000 includes Part B and Part D. Enter the base premium as a health expense. |
| Social Security wage base and earnings limits | [SSA automatic determinations](https://www.ssa.gov/oact/cola/autoAdj.html) | $192,300 wage base and $25,560 / $67,920 earnings limits |
| Distribution tables | [IRS Publication 590-B, Appendix B](https://www.irs.gov/publications/p590b) | Owner age 75 and sole-beneficiary spouse age 60 use 28.3. The joint table covers spouse ages from 20. |
| Spousal election and early distributions | [IRS regulation discussion](https://www.irs.gov/irb/2024-33_IRB), [IRS Notice 2022-6](https://www.irs.gov/pub/irs-drop/n-22-06.pdf) and [IRS payment guidance](https://www.irs.gov/retirement-plans/substantially-equal-periodic-payments) | Use the elected uniform divisor only if the plan permits it. Verify the eligible federal rate before using a new rate above 5%. |
| IRA basis and nonqualified annuity cost recovery | [IRS Form 8606 instructions](https://www.irs.gov/instructions/i8606) and [Publication 575](https://www.irs.gov/publications/p575) | Exclude recovered basis from taxable distributions and remaining basis from the estimated exit tax. |

## Boundaries

- Traditional IRA deposits are nondeductible. Enter the combined balance and basis of the owner's applicable traditional IRAs. Confirm the direct Roth allowance against income and other deposits each year. The calculator models an employee's own compensation and uses the joint annual IRA cap across that person's traditional and Roth deposits. Spousal contributions without earnings, special recharacterizations, and partial income-phaseout calculations require separate review.
- Ordinary taxable brokerage yield is included in total return. Adjust the residual tax drag separately. The pooled model allocates proportional basis at sale. Realized losses are recorded without assuming a current deduction or a carryforward. The first-death adjustment uses the selected share and first post-death opening valuation. Exact date-of-death prices and lot-level records remain external.
- The Roth comparison uses each tested schedule's ending after-tax purchasing power, assuming the selected exit rate on the remaining taxable portions of retirement accounts. It leaves taxable holdings unsold. Both no-conversion and candidate schedules apply the same surplus policy. Choosing cash versus brokerage changes later investment income and can change the preferred plan.
- The New York exclusion for inherited distributions follows the decedent's eligibility. Check partial years and beneficiary allocations against the [New York IT-201 instructions](https://www.tax.ny.gov/forms/html-instructions/2026/it/it201i-2026.htm). The calculator uses annual ages, a standard deduction and simplified post-move state taxes. Check itemized deductions, multiple beneficiaries, SEPP accounts with after-tax basis, and qualified charitable gifts above pretax IRA value independently.

Run `node --test tests/unified-accounts.test.mjs` for the focused regression cases.

Run `node scripts/verify-annuity.mjs` to repeat the 324-plan comparison. It reconstructs remaining annuity basis from rounded annual distributions, allowing one dollar of rounding error in final wealth. It also counts cases where applying the former full-balance exit tax to the current set of strategies would change the winner. This isolates the valuation rule within the current implementation.

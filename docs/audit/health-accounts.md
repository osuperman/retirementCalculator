# Healthcare and accounts

**Hold release for review.** The model can recover the same IRA basis twice, tax a return of annuity cost and overstate New York tax on inherited IRA payments. The household total can also disagree with the amounts shown for each person.

Reviewed December 29, 2026 Eastern time (December 30 UTC) against the working tree based on `b475ed0`, including existing local edits. Sources below were checked on that date. All examples are fictional. No production formulas changed.

Run `node --test tests/audit-health-accounts.test.mjs`. The [test file](../../tests/audit-health-accounts.test.mjs) uses the register IDs below. Seven checks passed. Seven assertions reproduced six findings, including two household types for HA01. These assertions run under Node's TODO marker pending review. A successful Node exit alone does not clear them. The strict audit must report all seven. Remove the markers only after confirming the independent expectations pass.

Tests compare unrounded dollar amounts within half a cent, rounded display dollars and statutory limits exactly, and tax in whole cents. These tolerances allow the last rounding step only. Production functions supply observations. Expected results come from the stated references or the explicit financial identities below.

## Findings and proposed corrections

### HA01 · High · Traditional IRA basis can be used twice

A 60-year-old retires in July 2026 on a $120,000 annual salary, contributes $4,000 after tax during six months of work and converts the $96,000 opening pretax IRA. The year ends with $4,000 still in the IRA. Assume no growth, sufficient cash for tax and a $60,000 annual pension beginning in 2027. Convert the remainder in 2027. The spouse in the joint case has no income or IRA activity.

Under [IRS Form 8606 for 2026, Part I, lines 1–14](https://www.irs.gov/pub/irs-pdf/f8606.pdf), the nontaxable share is $4,000 ÷ ($96,000 + $4,000) = 4%. The first conversion recovers $3,840, leaving **$160**. The planner carries **$4,000**. The next conversion should add $3,840 to income. Both plans instead show $60,000 of modified adjusted gross income where $63,840 is expected.

Using [IRS Rev. Proc. 2026-35, 2027 Tables 1 and 3 and §3.15](https://www.irs.gov/pub/irs-drop/rp-26-35.pdf), the single filer owes $1,280 + 12% × ($63,840 − $16,600 − $12,800) = $5,412.80 in federal ordinary income tax under the bracket method. The app reports $4,952. Joint tax should be $2,560 + 12% × ($63,840 − $33,200 − $25,600) = $3,164.80. The app reports $2,704. Both estimates are **$460.80 too low**. The difference can affect Roth rankings and income-based benefits.

`src/finance/accountRules.js` computes the correct fraction in `iraRecovery`. In `src/finance/engine.js`, the working and retirement branches of both `simulate` and `simulateCouple` floor prior basis less recoveries at zero before `creditExtraSaving` adds the deposit. Apply the floor once per owner after combining prior basis, eligible deposits and recoveries. Recheck the working years too. A separate single case at age 75 with a $246,000 IRA, $10,000 required withdrawal, $50,000 salary and $4,000 nondeductible deposit carried $4,000 instead of $3,840.

### HA02 · High · Annuity losses can erase tax basis

A single beneficiary starts 2026 with a legacy inherited nonqualified annuity worth $80,000 and unrecovered cost of $100,000. The contract grows 25% and requires full surrender in 2027. Assume no earlier payouts or other taxable income. [IRS Publication 575, Withdrawals and full surrender](https://www.irs.gov/publications/p575) limits taxable proceeds to the excess over unrecovered investment. $100,000 less $100,000 leaves zero taxable. The app records **$20,000 taxable and $815.75 tax**, both too high.

`engine.js` initializes `bInheritedBasis` to at most the opening value. Preserve actual unrecovered cost when a projection starts below cost. Limit the offset to available proceeds only when pricing a payment or valuing the account.

**Who can encounter this.** Existing and imported individual plans with a positive opening `balanceInherited` can use this path. In isolated Node checks, the current import logic accepted a complete JSON scenario, its embedded “Scenario data v2” equivalent and a plain-text import with 15 recognized settings and no skipped entries. All three reproduced the $20,000 income error and $815.75 tax. The text example used a 2026 start, single filer age 60 retiring now through age 61, 25% post-retirement return, zero inflation and cash return, and the “Inherited (BCO)” section with $80,000 balance, nonqualified annuity, $100,000 cost, 10-year payout, owner born in 1965 and deceased in 2025, final calendar year 2027. The check followed `startPlan`, `parseSettingsText`, `normalizeInputs`, `inputError` and `simulatePlan`.

The current [individual editor](../../src/App.jsx) exposes the older opening account when the plan or its restore point has a balance or a listed account. Choosing the after-tax annuity shows “Money the owner paid in after tax”. A new entry created through [the inheritance list](../../src/ui/InheritanceList.jsx) instead uses a dated record with its own basis. This distinction was checked in the UI source without clicking through a browser.

**Controls.** A dated annuity received December 31, 2025 with the same opening market value, cost, growth and deadline produced zero taxable income and tax. A legacy account opening at $100,000 value and $100,000 basis that fell 20% during 2026, regained 25% in 2027 and paid out in 2028 also produced zero tax. The defect occurs when the loss predates the starting balance.

### HA03 · Medium · Dated IRA distributions miss the New York beneficiary exclusion

A single New York resident receives $20,000 from a traditional IRA on January 1, 2026. The sole beneficiary has no other income. The owner was born March 1, 1956 and died October 31, 2025. Assume an eligible distribution, no other beneficiaries and the full exclusion available. [New York 2026 IT-201 instructions, line 29, Beneficiaries](https://www.tax.ny.gov/forms/html-instructions/2026/it/it201i-2026.htm) permit $20,000 of exclusion in this case. Expected state tax is zero. The app charges **$487.75** even with the inherited-account eligibility flag enabled. Federal income stays at $20,000.

`inheritances.js` pools ordinary payments. The two withdrawal solvers in `engine.js` lack owner-specific eligible amounts for these entries. The older `inheritedNyEligible` flag controls only the single opening account. In separate complete JSON imports, setting it to true versus false changed state tax on the legacy IRA from $487.75 to zero when enabled. The dated IRA produced $487.75 in both cases. The dated record has no independent New York eligibility control. Carry eligibility, owner, dates and remaining allocated exclusion per beneficiary into the state calculation. Confirm any unknown share or previous exclusion before applying it.

### HA04 · Medium · By person can omit entire withdrawals

A couple ages 67 and 66 spends $15,000 in 2026. Only the first person has assets, a $10,000 qualified workplace Roth and a $10,000 HSA. With no healthcare costs, $10,000 of Roth and $5,000 of taxable HSA withdrawals leave $5,000. The household totals agree. Both figures in the first person's detail are **$0**, understating funding by **$15,000**.

`engine.js` builds `ownerDetails` without workplace Roth or taxable HSA draws. [By person](../../src/ui/CoupleOwnerDetailGrid.jsx) labels the narrower amounts as withdrawals and can hide the entire grid. Carry the complete amount for each source and a separate medical-only HSA figure for the healthcare export in `src/App.jsx`. Recheck SEPP payments separately. This test verifies the data consumed by the component, with no claim of a rendered browser check.

### HA05 · Low · Marketplace estimate differs from annual tax reconciliation

For 2025, one eligible resident of the contiguous states earns $30,119 with identical annual enrollment and benchmark premiums of $12,000. [2025 Form 8962 instructions, Worksheet 2, Table 2 and line 8a](https://www.irs.gov/instructions/i8962) give 199% of $15,060 after dropping the fraction, then $30,119 × 0.0196 rounded to **$590**. The planner's continuous interpolation produces **$602**, overstating annual net cost by **$12**. This is a planning approximation. Use year-specific worksheet rounding for reconciliation or explicitly explain the difference. The 2025 result does not establish the exact size in newer years.

### HA13 · Medium · The exact 133% Marketplace threshold can fall in the wrong band

In the same full-year coverage setup for 2027, $21,226.80 is exactly 133% of $15,960. The 2027 applicable percentage is 3.23%. Before tax-form dollar rounding, the annual contribution should be **$685.63**. The calculator applies 2.15% and reports **$456.38**, overstating assistance by **$229.25**. The 2026 threshold control works. This is a narrow fractional-dollar case tested directly in `engine.js` → `estimateAcaHealthcareCost`. Compare cross-products in integer monetary units before interpolating, respecting tax-year rounding. The official rate sources are in HA08.

## Register of checks that passed

Each row names the scope tested. A passing example covers only the stated conditions.

| ID | Calculation and location under src/finance | Rule, timing, example and source |
|---|---|---|
| HA06 | Medicare surcharge, `engine.js` → `computeIrmaaSurcharge` | Monthly Part B less standard premium plus Part D adjustment, multiplied by covered person-months. Tested $1 below, at and above all five single and joint thresholds in 2026 and 2027. For example, one full year at $112,001 in 2027 gives ($293.10 − $209.40 + $15.40) × 12 = $1,189.20. [SSA HI 01101.020 B–C](https://secure.ssa.gov/poms.nsf/links/0601101020), [CMS 2026](https://www.cms.gov/newsroom/fact-sheets/2026-medicare-parts-b-premiums-deductibles) and [CMS 2027](https://www.cms.gov/newsroom/fact-sheets/2027-medicare-parts-b-premiums-deductibles). |
| HA07 | Medical costs, `schedule.js` → `medicalSchedule`, `engine.js` → `simulate`, `src/ui/costModel.js` → `costRows` | July 2027 start with $12,000 and $6,000 annual costs, $112,001 in 2025 income. Six months at each price plus six months of surcharges gives $9,595, leaving $40,405 cash. Approved $112,000 income gives zero surcharge. See HA06. |
| HA08 | Poverty guideline and assistance, `engine.js` → `federalPovertyLevel` and `estimateAcaHealthcareCost` | Credit is limited by actual premium and benchmark less expected contribution for covered months. One person at $62,600 in 2026 pays 9.96% or $6,234.96 against $12,000 equal premiums. Tested entries at 100%, 150%, 200%, 250%, 300% and 400%, just outside eligibility and with partial coverage. [HealthCare.gov guidelines](https://www.healthcare.gov/glossary/federal-poverty-level-fpl/), [2026 IRS Rev. Proc. 2025-25 §3](https://www.irs.gov/pub/irs-drop/rp-25-25.pdf), [2027 IRS Bulletin 2026-31 §3](https://www.irs.gov/irb/2026-31_irb). See HA05 and HA13. |
| HA09 | HSA room and reimbursement, `engine.js` → `getContributionLimits`, `policy.js` → `coupleHsaRooms`, `hsaEligibleFraction`, `qualifiedHsaExpenses` | Multiply annual limit plus age-55 catch-up by eligible months ÷ 12. In 2027 the shared $9,000 family allowance and two catch-ups allow $10,000 and $1,000. At 65, $1,200 of expenses plus $4,200 eligible premiums cover $5,400, capped by bills. [2026 limits §2](https://www.irs.gov/pub/irs-drop/rp-25-19.pdf), [2027 limits §3](https://www.irs.gov/pub/irs-drop/rp-26-24.pdf), [IRS Publication 969, married people, Medicare and premiums](https://www.irs.gov/publications/p969). |
| HA10 | Roth ordering, `engine.js` → `rothTaxableEarnings`, `rothEarlyPenaltyBase`, `policy.js` → `rothQualified`, `planRothEarnings` | Contributions first, then conversions by vintage, taxable portion first, then earnings. A nonqualified $11,000 IRA draw in the fixture has $1,000 earnings and $5,000 penalty base before exceptions. A $5,000 designated plan draw with 60% basis has $2,000 earnings until qualified. [IRS Publication 590-B, chapter 2](https://www.irs.gov/publications/p590b) and [designated Roth FAQ](https://www.irs.gov/retirement-plans/retirement-plans-faqs-on-designated-roth-accounts). |
| HA11 | Inherited IRA, `engine.js` → `inheritedRmdRequirement` | Nonspouse, 2025 death after required beginning date. Age 60 beneficiary in 2026 takes $271,000 ÷ 27.1 = $10,000, next year $261,000 ÷ 26.1 = $10,000. Before that date, the tested ten-year election gives zero in 2034 and full liquidation in 2035. [IRS Publication 590-B, chapter 1 and Appendix B Table I](https://www.irs.gov/publications/p590b). |
| HA12 | Pooled basis and estimated exit value, `accountRules.js` → `basisSold`, `iraRecovery`, `afterTaxWealth` | Selling one quarter removes $25,000 of $100,000 basis. HA01's first recovery is $3,840. Estimated real wealth is ($200,000 − 20% × $100,000) ÷ 1.03² for two years of inflation. These are model conventions under [account rules](../ACCOUNT_RULES.md), with IRA allocation under Form 8606. |

## Built-in checks and the calendar

The 172 built-in checks (`selfTests.js` → `runSelfTests`) compare worked answers under 2026 rules. Some used the current year, so the couple HSA and early-payment (SEPP) checks would have failed from January 1, 2027. They now start in 2026. For HA09, the older spouse's limit is $8,750 + $1,000 = $9,750 in 2026 and $9,000 + $1,000 = $10,000 in 2027. Projections are unchanged. `tests/finance.test.mjs` runs all the checks with the clock in 2026 and 2036, with no failures allowed.

## Remaining uncertainty

Coverage is partial for income history gaps, ACA solver convergence, overlapping household coverage, survivor elections, HSA proration when coverage changes, withdrawal penalties, annuity payout type, account-level return assumptions and mixed taxable lots. No independent exhaustive verification was made of Alaska or Hawaii rules, exceptions to subsidy eligibility, tax-exempt interest, married filing separately, plan-specific premiums, rare inheritance elections or laws beyond published years. A withdrawal example does not verify a household's eligibility. Refresh threshold tables and worked examples when the next IRS, HHS, CMS, SSA and New York releases become available.

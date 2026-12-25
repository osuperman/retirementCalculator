# Retirement planner • Unified findings and recommendations

**22 December 2026 · Reviewed version `93e67b13a0ebc2d5c316974d0f1949d008ae66ec` · Decision record**

## Decision

**Keep the calculator available for exploring scenarios. Withhold definitive recommendations for maximum spending, retirement timing, survivor income and Roth strategy when the affected rules are in play.** The most serious defect can show a $20,000 spending limit for a plan that the same engine funds at $47,000. Other errors can make plans look either stronger or weaker. Applying one safety margin would leave both kinds of errors in place.

The first release should protect saved plans and sensitive data, distinguish an unresolved calculation from an unfunded plan, and correct the treatment of wages, debt and benefits. Give the user a visible reason whenever a recommendation is withheld. Improve the optimization and forecasting features after those inputs reconcile.

This report consolidates the [revised review](AUDIT_2026-12-22.md), including its response in section H, and the independent 35-item audit of the same code. The register below covers all 95 A identifiers and all 35 independent findings, including the joint-life distribution issue that appears only in the first review's verification matrix. These are overlapping observations, defects, assumptions and feature gaps. The register gives each one a primary home. Its priorities supersede both earlier roadmaps. **No application fixes have been made or certified.**

## What the checks establish

| Decision | Evidence from synthetic plans | Final assessment |
|---|---|---|
| How much can I spend? | With Marketplace assistance enabled, changing only the entered budget produced blank, $19,500 or $20,000. A fresh $500 scan found funded cases through $47,000. | **Critical.** $47,000 is a demonstrated lower bound on the maximum for this model. Higher unresolved cases prevent certification. |
| Does working longer help? | For the same couple, moving the first retirement from 57 to 66 reduced ending assets from $4.21M to $3.42M. The engine starts saving all surplus wages only once one partner retires. | **High.** Fix the change in accounting. A later retirement need not always win under taxes and benefits. |
| Are the bills covered? | A working household with $110,000 salary and a $12,000 card balance could not apply wages to the debt. Separately, a $5,000 pension covering $5,000 of bills failed at zero assets. | **High.** Separate cash shortfalls, outstanding debt, reserve adequacy and the legacy goal. |
| How likely is success? | In a fresh zero-return test, $100,000 funding two $51,000 years failed all 50 fixed-budget paths. All 50 flexible paths passed after a $5,100 cut. One unresolved path elsewhere can blank the entire rate while leaving a chart of completed paths. | **High for interpretation.** Show both budgets on identical paths, cut size and duration, and the existing legacy measure separately. |
| What income can a survivor use? | A $36,000 survivor estimate generated $108,000 across ages 56–58 in the ordinary case with no special eligibility. An unconfirmed transfer allowed about $133,506 in withdrawals over two years despite a warning. | **High for affected households.** Benefits need start dates. Keep assets with unresolved ownership out of the confirmed plan. |
| Are Roth taxes and rankings reliable? | A missing first Roth contribution year produced about $194,611 in lifetime tax versus $22,198 with 2026 entered in one case. The optimizer also included $100,000 of annuity basis in its taxable exit amount. | **High for the missing year. Medium for the tested ranking effect.** Preserve uncertainty about early years and track remaining basis by account. |
| Can I trust a saved or shared plan? | The Save check skips most nonnumeric changes. In couple mode chat edits can target inactive individual fields. Chat can send the plan, including names and notes, to a configured service. | **Release priority.** Correct saving, recovery, disclosure and active-plan edits before expanding chat. Live backend exposure remains unverified. |

### What holds up

The revised review reports exact agreement at 18,900 points for the tested 2026 federal, investment and New York tax calculations, 14 long projections within $41 after aligning timing, and 1,128 Marketplace and Medicare boundary checks. The independent audit exercised 36 scenarios with 18,000 seeded paths and checked 164 annual rows. The other reviewer reproduced six sensitivity results. These checks support the core arithmetic within the tested assumptions. They cannot establish whether the right income, people, dates or eligibility went into a calculation.

On this pass, **95 of 95 repository tests passed**. Lint still aborts in the React Hooks plugin at [RothOptimizer.jsx](src/ui/RothOptimizer.jsx) with `context.getSource is not a function`. The revised review reports that six of 13 deliberately introduced errors escaped the suite. Its larger tax grids, historical comparisons and mutation tests were reviewed as supplied evidence. They were not all rerun here.

## How to resolve the disputed findings

### 1. A failed calculation must never decide affordability

[The spending search](src/finance/engine.js#L8444) rejects an invalid baseline, starts from the typed budget and treats an invalid trial as unaffordable. Its binary search assumes all affordable values form one continuous interval. The following fresh scan disproves that assumption for the current implementation.

| Annual lifestyle spending in today's dollars | Result on the $500 grid |
|---|---|
| $0–$20,000 | Funded |
| $20,500–$40,500 | Unresolved |
| $41,000–$47,000 | Funded |
| $47,500–$54,000 | Unresolved |
| $54,500–$90,000 | Unfunded |

Use the [zero fixture](tests/fixtures.mjs), single, 2026, retired at 60 through 90. Set returns to 5%, cash and inflation to 3%, traditional IRA $900,000, brokerage $150,000, cash $80,000, annual health costs $16,000 then $7,000, Social Security $26,000 at 67, household size one, Marketplace eligible and estimate enabled, annual and benchmark premiums both $15,000. Typed budgets of $35,000, $45,000, $50,000, $60,000 and $80,000 produced blank, $19,500, blank, $20,000 and $20,000 respectively.

**Recommended behavior**

- Track input validity, calculation status, funding and goal attainment separately. A harmless notice stays visible. An essential missing input blocks only the conclusions that depend on it. Reserve “even $0 fails” for a completed zero-budget test with a genuine gap.
- Evaluate both sides of tax and credit thresholds. Reconcile each candidate's actual withdrawals, income, premium, tax and residual cash. Identify competing feasible solutions and specify the withdrawal policy. Never invent income to reach a subsidy floor. A full-premium fallback is a separately labeled scenario. Medicaid and New York Essential Plan eligibility require independent checks. See [IRS premium tax credit guidance](https://www.irs.gov/affordable-care-act/individuals-and-families/questions-and-answers-on-the-premium-tax-credit).
- Use a fixed search domain independent of the typed budget. Search each relevant interval, verify the final grid point and higher candidates, and round once. If higher values remain unresolved or the search hits a cap, show the highest confirmed amount with its limitation. Use an exhaustive bounded scan as the test reference.
- In [Monte Carlo](src/finance/engine.js#L8204), count every attempted path. For 80 successes, 15 failures and five unresolved paths, report **80–85%** possible success. Label this as uncertainty from unresolved calculations. Report sampling error separately. Suppress unconditional percentiles when paths are missing, or explicitly identify the completed subset and its size.

### 2. One rule for wages, retirement dates and spending

Adopt **explicit additional savings** as the simple default for new plans. Also support a full working budget for users who want to test affordability. Use the same policy while both work, while one works and in transition months.

- In the simple mode, deduct payroll costs, taxes, contributions, scheduled debt and explicit one-time obligations once. Show the remaining take-home pay, the amount assigned to household costs and the amount explicitly saved. Treat unallocated pay as spent outside the plan. Ask how much a working spouse contributes toward shared expenses. Mark affordability as conditional wherever living costs are unknown.
- In the full budget, enter working expenses separately, fund the household's bills from net income, then allocate the surplus as directed. Record missed payments, interest and ending principal separately. Count each missed cash obligation once. Retain genuine debts in both modes.
- Keep existing saved values and dates. Version the assumptions, preview old and new results and ask the user to confirm the change. Never silently assign surplus, switch the plan to next year, or replace an unknown wage with a factual zero.
- Anchor projections to a balance date and an explicit first period. Use overlapping eligible months for work, pensions, claims, Medicare, survivor costs and death. A July start for 12 months of $24,000 annual work pays $12,000 in each calendar year. If the product uses calendar-year durations, label them clearly.

### 3. Four severity changes after cross-checking

| Finding | Final disposition and reason |
|---|---|
| Brokerage loss basis | **Medium.** Selling $20,000 of a $50,000 position with $100,000 basis leaves $60,000 under proportional allocation. The engine leaves $80,000. The $20,000 difference concerns basis. After recovery to $75,000, another $20,000 sale produces $4,000 gross gain under proportional allocation before loss offsets. Correct the basis and keep realized losses separate. Actual tax depends on losses and other income. |
| Annuity basis in the Roth comparison | **Medium.** A fresh test using the explicit nonqualified annuity type gave $578,000 for $600,000 of assets including $100,000 of fully recoverable basis at a 22% exit rate. The $22,000 valuation error is real. The adjustment can differ by strategy. No first-place change appeared in the expanded sample below. |
| Unknown beneficiary election | **High for reliance on survivor cash flow.** The warning and suppression of maximum spending help. The projection can still spend the money. Show a confirmed case and clearly conditional alternatives until access is established. |
| Death before the claim month | **Medium as a timing defect, high priority within the survivor work.** A June death and October claim produced a $4,025 deceased-worker component. A separate survivor underpayment affects the household total. Test both entitlements independently, including the month of death. |

**Additional Roth check.** The supplied ranking script sets `inheritedTaxType` but the fixture already sets `inheritedPlanType`, which [takes precedence](src/finance/engine.js#L4536). I explicitly selected `nonqualifiedAnnuity` for both the valuation and ranking tests. The original grid yielded 18 usable plans and zero changes of winner. On an expanded grid, 147 of 324 plans had at least one eligible option. **92 of 147** had different basis adjustments across eligible options to the nearest dollar. **Zero of 147** changed winner. Equal impact across strategies is therefore unsupported. A ranking reversal remains unproven.

To reproduce, start from the zero fixture, retired at 62 through 90, employer balance $300k, $500k or $900k, cash and brokerage $150k each, inherited annuity $300k with $150k or $300k basis, death in 2025 and decedent born 1950. Use 5% returns, 3% cash and inflation, $28k Social Security at 67 or 70, expenses $40k through $105k in $2,500 steps. Run [compareRoth](src/finance/rothOptimizer.js#L3) at 22% with reserve protection off. Re-rank eligible options adding back 22% of the lesser of starting basis and terminal annuity value, discounted by the same factor as the engine. This isolates the haircut under the model's earnings-first assumption. A production fix should carry actual unrecovered basis through withdrawals and losses. See [IRS Publication 575](https://www.irs.gov/publications/p575).

## Unified work register

The **A** column refers to the numbered findings in the revised audit. The **R** column uses the independent review's original 01–35 numbering. The register groups observations by the fix that resolves them. Each row includes a check for completion. Follow this order, with annual rule updates running alongside the first stage.

### Stage 1 • Protect plans and stop misleading outputs

| Work | A | R | Required result |
|---|---|---|---|
| Save and recovery | 11, 58 | 31 | Compare every persisted value, including toggles, selections and nested changes. Recover corrupt data without overwriting it. Detect conflicting tabs, handle storage failure and restore a backup. |
| Validation and import | 36, 53, 54, 55, 87, 92 | 11, 32 | One schema for form, text, file and chat. Reject negative costs and impossible timelines consistently. Convert percentage units once. Every accepted export reloads equivalently. An empty projection must leave the optimizer usable. |
| Chat privacy and correctness | 12, 13, 14 | 34 | Disclose what leaves the device before sending, minimize fields and exclude names and notes by default. Preview edits for the active person and shared fields. Verify server-side access, size, rate and cost controls if deployed. Mocked requests establish a code concern only. |
| Test and deployment checks | 59 | 33 | Repair plugin compatibility and review the event handler named like a Hook. Require successful lint, tests and build before deployment. Add independent numerical examples and tests that detect the missed mutations. |
| Spending and simulation reliability | 01, 04, 05, 06, 21 | 05 | Implement the status and threshold rules above. Verify spending is independent of its starting guess. Unrelated wage history must no longer toggle a $76,000 answer. Test both sides of New York tax steps and insurance thresholds. |
| Funding and flexible spending | 45, 46, 66 | 01, 04 | Use actual unmet obligations across summary, comparison, optimizer and risk views. Show zero reserves separately. Test the two-year $51,000 case. State whether withdrawals trigger cuts and limit cuts to discretionary spending. |
| Dated rules and derived ages | 35, 64 | 18 | Use published tables before extrapolation. Show last verified year by rule. Recompute statutory distribution ages after edits, imports and chat while preserving explicit overrides with warnings. |

### Stage 2 • Reconcile the household and survivor timeline

| Work | A | R | Required result |
|---|---|---|---|
| Working cash flow and debt | 02, 03, 47, 56 | 08, 09 | Show wages, tax, contributions, purchases, care, debt service, residual savings and unmet bills in a balanced ledger. Confirm payroll and asset payments cannot pay the same bill twice. Test one working spouse in either position. |
| Timing and readiness | 18, 42, 52, 65, 76, 89 | 03, 06, 10 | Use one horizon and valuation date. Show partial-year and first full retirement withdrawals separately. A $102k ending balance versus a $100k real goal at 3% inflation must give one answer everywhere. A one-year $101,010 cash case must find $101,000 on a $500 grid. |
| Survivor timeline and assets | 19, 31, 33, 34, 93 | 23, 24 | Separate planning horizon from death. Apply survivor costs even before retirement, ask only relevant election questions, stop recurring bills after the last death and retain a separate estate settlement. |
| Social Security and pension | 09, 29, 30, 60, 68, 81, 94 | 20, 21, 22, 29, 30 | Distinguish own benefit, spousal supplement and survivor benefit. Respect eligibility, filing, reductions and month overlap. Offer a first-eligible-month override. Test early death during claim comparison and partial pensions. Explain assumed future work in benefit estimates. |
| Health coverage and surcharges | 22, 24, 27, 28, 57, 70, 71, 83, 84 | 25, 26, 27 | Price each covered person by month. Separate tax household size from Marketplace enrollment. Recompute assistance after withdrawal changes. Preserve income and status by tax year. Stop HSA eligibility at Medicare and recurring medical expense classifications at death. Keep old eligible receipts separate. |
| Withdrawal order | 20, 67 | — | Respect penalties, account access and required distributions before arbitrary person order. Swap spouses in symmetric cases and compare individual joint filing against equivalent couple inputs, including zero Social Security. |
| Household setup | 50, 51, 73 | — | Preview mode transfers and account omissions. Preserve original plans, distinguish unknown salary from zero, flag unfunded contributions and confirm household size independently of filing status. |
| Three distinct smaller issues | 95 | 17, 19, 28 | Supply actual 2025 rules or mark that start unsupported. Define elapsed months for part-time work. Check the decedent's would-be eligibility date and beneficiary share for New York pension exclusions. |

### Stage 3 • Correct account rules before ranking strategies

| Work | A | R | Required result |
|---|---|---|---|
| Roth history and basis | 07, 85 | 12 | Request the first contribution tax year. For existing IRAs with unknown history, show a clearly labeled conservative bound using the start year and allow correction. Separate conversion clocks and qualification tests. Preserve $80k of unused contribution basis through a drop to $50k. |
| Required distributions | 37, 75, 82, plus section C | 13, 14 | Check relationship, eligibility, death date, required beginning date, payout deadline and spousal election. Include the younger sole-beneficiary spouse table. Test $102k ÷ 10.2 = $10k for the older eligible beneficiary and $246k ÷ 28.3 ≈ $8,693 for the qualifying 75/60 couple. |
| Early distributions | 62 | 15 | For a new substantially equal payment schedule, validate method, calendar-year age, permitted interest and table range. For $500k at 5% and age 50, verify the fixed-amortization example near $30,156. Keep established payment schedules distinct. |
| Taxable accounts and ownership | 32, 86, 90, 91 | 02, 07, 35 | Allocate basis proportionally in the pooled model. Record losses separately, respect ownership and potential date-of-death basis adjustments, allow a total loss and prevent a tiny yield silently disabling the entire tax drag. |
| Roth conversion comparison | 08, 15, 48, 49, 69, 88 | 16 | Support traditional IRAs and after-tax basis before recommending IRA conversions. Apply one explicit cash reserve and reinvestment policy across strategies. Compare after-tax real wealth for equal spending and risk constraints. Show taxes, credits and Medicare effects. Describe the winner as best among tested schedules. |
| Federal and state scope | 61, 63, 72, 74 | — | Correct Social Security taxation for qualifying survivors. Identify standard-deduction limitations, confirm pension type and state, and label simplified move-year and non-New York calculations. Flag cases requiring separate itemization or state analysis. |
| Saving assumptions | 16, 17 | — | Offer flat, indexed or salary-linked contributions and explicit IRA, Roth and taxable saving. Enforce compensation, combined limits and match rules. Show requested versus credited amounts. |

### Stage 4 • Improve risk estimates and usability

| Work | A | R | Required result |
|---|---|---|---|
| Historical and simulated paths | 10, 38, 39, 40, 43, 77 | — | Pair historical returns with matching inflation and label constant-inflation replays. Specify arithmetic versus compounded returns. Calibrate volatility and correlations explicitly. Apply path-specific indexing and benefit floors as applicable. Provide a repeatable seed, run count and sampling interval. |
| Spending and stress tests | 23, 25, 26, 41, 44 | — | Label steady-return spend-down, its horizon and reserve. Add separate medical and premium growth, care, fees, benefit reductions, long life and late or missing inheritance. Show changes to real spending, first gap, legacy and fixed-budget success side by side. |
| Presentation and accessibility | 78, 79, 80 | — | Reconcile banners, narrative, help and documentation. Label nominal versus real dollars and annual versus total costs. Show couple spending cuts, make survivor scaling explicit, keep long simulations responsive and test keyboard and screen-reader access. |

## Rule checks and remaining uncertainty

- **2027 data are available.** Use the [IRS tax schedules](https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts), [retirement contribution limits](https://www.irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500) and [Marketplace percentages](https://www.irs.gov/irb/2026-31_irb). Keep source, effective date, units and test boundaries with each table. Check all supported years before release.
- **Medicare.** The [2027 SSA tables](https://secure.ssa.gov/poms.nsf/links/0601101020) include Part D. The first surcharge starts above $112,000 for single and $224,000 for joint filers. For 2027, $160,000 on a joint 2025 return falls below the joint threshold. Store the status with the [income record SSA uses](https://secure.ssa.gov/apps10/poms.nsf/lnx/0601101010). Model an [approved reassessment after death](https://secure.ssa.gov/poms.NSF/lnx/0601120010) separately.
- **Social Security.** Apply [spousal benefit rules](https://www.ssa.gov/oact/quickcalc/spouse.html), [survivor eligibility and exceptions](https://www.ssa.gov/survivor/eligibility), the [full-month rule at 62](https://www.ssa.gov/benefits/retirement/planner/agereduction.html) and [benefit taxation by filing status](https://www.irs.gov/publications/p915) independently. The [2026 Trustees projection](https://www.ssa.gov/news/en/press/releases/2026-06-09.html) supports a reduced-benefit stress test. It does not establish a scheduled cut.
- **Accounts.** Derive tests from [IRS distribution and Roth rules](https://www.irs.gov/publications/p590b), [Form 8606 instructions](https://www.irs.gov/instructions/i8606), [HSA rules](https://www.irs.gov/publications/p969) and [substantially equal payment guidance](https://www.irs.gov/retirement-plans/substantially-equal-periodic-payments). A universal 5% interest ceiling would be incorrect. For applicable methods the ceiling is the greater of 5% and the permitted 120% federal mid-term rate.
- **New York.** The [2026 IT-201 instructions, line 29](https://www.tax.ny.gov/forms/html-instructions/2026/it/it201i-2026.htm) support checking when the decedent would have qualified. Confirm conversion-specific treatment separately. State health-program eligibility, exact survivor examples, medical assumptions, combined conversion and premium cases, and live chat protections still need targeted verification.

## Release criteria and next features

1. Freeze the counterexamples above as portable tests, including failing cases, before changing behavior. Derive expected values independently. Use synthetic data and keep local household files out of the fixtures.
2. Reconcile annual cash, account basis, benefits, taxes, principal and unmet bills. Test individual and couple modes, January and December transitions, swapped spouses, the last death, missing values and threshold crossings. Require an explanation for each change to a previously passing scenario.
3. Repeat the 36 reference scenarios, the revised review's stress and boundary suites, the expanded annuity comparison and seeded fixed versus flexible runs. Compare outcomes under identical paths. Check the default settings as well as hand-entered cases. Re-run lint, tests, build, save recovery, import/export, mobile, print and accessibility checks.
4. Release each recommendation only when its checks pass or its unsupported cases are visibly excluded. Publish the assumptions, verified rule years and changes to existing projections. Record remaining limits in the app.

**Most useful next features.** After the core checks pass, prioritize one-click stress comparisons, survivor-aware claiming, explicit savings and an after-tax Roth comparison for couples. Then add multiple dated spending events, configurable withdrawal order, adviser-friendly annual CSV export and additional state rules where maintainable. Defer account linking, tax-lot tracking, speculative inheritance probabilities and a wholesale engine rewrite.

**Until then**, keep debts visible, compare fixed and flexible budgets, test a plan without inheritance, and enter known Roth history. Treat pre-65 healthcare as an annual cost in today's dollars. If using a net premium estimate, disable automatic assistance to avoid counting it twice. Verify benefit statements and material tax or enrollment decisions independently. No synthetic result above is a personal retirement forecast.

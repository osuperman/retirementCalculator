# Unified audit verification · December 22, 2026

The four stages were exercised locally using synthetic plans. No customer data or live chat requests were needed. The figures below describe the test cases only.

## What changes for existing plans

1. **Saving and results.** Keep a downloadable backup. The planner checks imports, detects conflicting saves and offers recovery. It reports unpaid obligations separately from depleted reserves. A projection with an unresolved tax or premium calculation cannot establish affordability. The spending estimate checks annual lifestyle budgets in $500 increments through $250,000 with steady returns, separate healthcare and no required legacy reserve.
2. **Working years and survivors.** Review the January 1 start year, wage assumptions, monthly eligibility and survivor elections. Older plans can preview and confirm the updated wage rule. With specified savings, unassigned wages are spent elsewhere. Entering a full working budget allows the model to invest surplus. See [household assumptions](HOUSEHOLD_RULES.md) for annual cash netting, death-year treatment and coverage limits.
3. **Accounts and taxes.** Check Roth history, traditional IRA basis, inherited-account elections and extra deposits. Rankings estimate after-tax purchasing power among the schedules tested. Brokerage losses are tracked without a loss carryforward. See [account rules and dated sources](ACCOUNT_RULES.md) for the published inputs, assumed future years and tax limitations.
4. **Risk and comparisons.** Compare the full budget and flexible spending on the same market paths. The app reports cuts, unresolved paths and sampling uncertainty separately. Historical replays use December-to-December [CPI-U](https://fred.stlouisfed.org/series/CPIAUCNS) unless constant inflation is selected. This is a purchasing-power proxy. Actual [Social Security COLAs](https://www.ssa.gov/oact/cola/colasummary.html) use a different index and timing.

## Repeatable checks

| Command | Observed result |
|---|---|
| `npm test` | 142 passed, zero failures and zero skipped |
| `npm run lint` and `git diff --check` | Passed |
| `npm run build` | Passed with Vite plugin deprecation and bundle-size warnings |
| `node scripts/replay-audit.mjs` | 36 reference cases and three allocation variants, each with 500 paths at seed 721. All 19,500 paths completed without invalid results. |
| `node scripts/verify-annuity.mjs` | 324 plans, 3,564 projections and 147 plans with eligible options. The annual reconstruction of annuity basis agreed within $0.10 of the terminal valuation. Applying the old full-balance tax to today's strategy set changed three winners. |

The reference case ended with $3,037,728 in nominal assets under steady returns and funded the full budget on 82.6% of paths. The same seed gave 24.0% for retirement at 55, 93.4% at 65, 39.2% without Social Security and 61.2% with 6% medical inflation. These runs check reproducibility and sensitivity. They cannot establish the accuracy of a personal forecast.

Two focused regressions illustrate the difference between a computed result and a reliable conclusion.

- In the Marketplace spending example, $47,000 was the highest confirmed annual budget. Fourteen higher grid points from $47,500 through $54,000 were unresolved. The app leaves the maximum unknown.
- With $100,000, zero returns and two $51,000 budgets, the fixed plan failed. Cutting the second year's spending by $5,100 funded the flexible plan. The app reports the cut alongside the result.

## Independent checks from the earlier review

The local tax grids found zero discrepancies across 56,700 cases covering federal and New York calculations in 2026 and 2027 and New York projections in 2033. The 2026 health grid passed 1,008 Marketplace and 120 Medicare surcharge checks. These separate review scripts are local to the audit workspace and are outside the project test suite.

The older stress harness passed **375 of 379** checks after adapting it to terminated projections and disallowed distribution ages. All four flags have focused coverage in [the risk regression tests](../tests/unified-risk.test.mjs).

| Flag | Finding |
|---|---|
| No assets and income exactly equal to expenses | Every bill was paid. The older check treated zero reserves as a missed payment. |
| Scheduled debt covered by pension | The debt was repaid with no cash shortfall. The older check treated nonpositive net assets as failure. |
| Earlier inheritance | Moving $300,000 from 2032 to 2031 increased taxable cash interest and changed later withdrawals. Ending wealth fell by $5,275. Both runs recorded one deposit. The older test required earlier receipt to always improve the outcome. |
| $45,000 lifestyle budget with premium assistance | In 2027 the full-price case produced $19,724 of modeled income. A $400 net premium produced $15,681, below the modeled $15,960 floor. The calculator flags the circular result as unresolved and shows full price as a fallback. Check [Marketplace credit eligibility](https://www.irs.gov/affordable-care-act/individuals-and-families/questions-and-answers-on-the-premium-tax-credit) and state coverage separately. |

## Browser checks and deployment limits

Local Chromium checks covered save recovery, conflicts, import and export, invalid ages, couple setup, survivor comparisons, chat consent, matched risk runs and stress cases. Keyboard activation and form labels were checked. The 390-pixel viewport had no horizontal overflow. Three charts were visible in print mode. A full screen-reader review is outstanding.

The production chat function requires an access token, provider key and D1 quota binding. Cross-origin hosting also requires the trusted site origin. Missing configuration disables chat while local planning remains available. Follow [production chat setup](../CONFIG_SETUP.md#production-chat) before enabling it. The deployed endpoint, quota enforcement on Cloudflare and provider billing were not tested live.

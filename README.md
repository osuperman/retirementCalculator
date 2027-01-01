# Retirement Planner

A Vite + React retirement projection tool focused on tax-aware drawdowns, Roth conversion planning, RMDs, healthcare costs, and sequence-of-returns risk.

The UI is `src/App.jsx`; production calculations and defaults live in `src/finance/engine.js`. Eligibility helpers and numerical closure are separate modules under `src/finance/`.

Start with the [unified audit verification](docs/UNIFIED_AUDIT_VERIFICATION.md) for changes to saved plans, test results and limits. Review the [household assumptions](docs/HOUSEHOLD_RULES.md) and [account rules](docs/ACCOUNT_RULES.md) before using the results. Older plans may need wage, eligibility and account history details.

## Documentation

- [Phase 7 guide](docs/PHASE_7.md) covers the retirement questions, plan review, reading preferences and roadmap. For saved plans and private history, see [complete backups](docs/COMPLETE_BACKUP.md).
- Use the [writing guide](design/WRITING_GUIDE.md) for language across the app, help and reports.

- For interface changes, start with the [Retirement Planner style guide](design/STYLE_GUIDE.md). Open [the palette preview](design/palette.html) locally to try colors and check contrast without changing the app.

- The September 2026 [methodology](RULES_AND_METHODOLOGY.md), [implementation map](CALCULATION_MODEL.md) and [accuracy report](docs/FINANCIAL_ACCURACY_UPDATES.md) document the earlier model. The December updates above take precedence.

- The [account integration feasibility review](docs/ACCOUNT_INTEGRATION_FEASIBILITY.md) covers local reconciliation and the tradeoffs of a future bank connection.

## Explore the planner

Choose **Guided** or **Compact** under **Help**. Both views use the same calculations. The choice is saved in this browser.

- **Guided** shows page instructions and menu hints. On a phone, Summary puts the outlook first. Choose **Show Summary guide** to read the instructions in either view.
- **Compact** starts with guides closed. Open **Help → Page guide** for steps, definitions and a related action.
- During first-time setup, **Mark Basics reviewed and continue** records that review. Later, the same choice is a small link under the settings. **Skip review for now** leaves the page unchecked. The number of pages reviewed is separate from missing details and plan alerts.
- Enter everyday retirement spending and choose **Apply budget** before saving the current plan. If you expect no everyday costs, choose **Confirm $0 a year**. Enter healthcare for each period that applies to each person, including 0 for a period you expect to cost nothing.
- In **Compare forecasts**, review the rates shown before saving a copy. The header action opens the new plan. The action below the rate editor leaves the current plan open.
- Each January, **Things to check** offers **Update my plan for 2027**. One window moves the first year, ages, loans and balances together and shows the result before you apply it. **Save a copy** leaves your plan as it is.
- **Explain my numbers** shows how the open projection produced a result. Pick a result and a year. **Inspect** opens that year for more detail. The Summary metrics also have a **Show the numbers** link inside **How to read this**.
- **Glossary** includes definitions, examples, related terms and links back into the planner. Try searching for “What is IRMAA?” to go straight to a definition. The explanations and glossary run locally.

See the [usability review and verification notes](docs/PHASE_6_USABILITY.md) for coverage and remaining limitations.

## Manage retirement

Open **Manage retirement** in the planner menu or use Search. Choose the arrow beside any page to see its sections without leaving your current page. The [Phase 8 guide](docs/PHASE_8.md) walks through the new views.

- **Annual action plan** builds a checklist from the selected year’s projection. Check off tasks, add reminders by month and save private notes. A checkmark records a review and has no effect on projections.
- **Plan history** records dated actual balances and captures snapshots of the open plan. Compare snapshots and save an earlier version as a separate scenario. Recording an actual balance does not change opening balances.
- **Retirement reports** opens one section at a time. Choose a preset and years, then use **Edit sections** to change the title and contents. Adding a section opens it immediately. Opening a sub-report through the menu or search includes it in your report. **Preview full report**, CSV and print/PDF cover every included section. The action checklist covers the first selected year. Personal task titles can appear in exports. Private journal notes and beneficiary names are omitted.
- **Estate and legacy** estimates what beneficiaries could receive after debts, a deferred-tax allowance, settlement costs and giving. Adjust the legacy target, beneficiary shares and downside assumption. These estimates do not affect withdrawals or create legal documents.
- **Property and debt** adds other properties, mortgages and installment loans to cash flows. Keep the primary residence and credit cards in their existing sections. Enter net after-tax rent and allow for selling costs and taxes. Sales occur at the start of the selected year and retire the mortgage. Scheduled payments are assumed made even when the projection flags a shortfall. The model does not simulate defaults or calculate rental income tax or depreciation.

Save the plan to keep the journal in this browser. Before the first save, journal entries are temporary and disappear on reload. Saved entries belong to a scenario and household mode. Plan exports and copies exclude the journal. Clearing site data or deleting a plan removes its local history.

**Roth explorer** starts with a short explanation, a worked example and a guide to the comparison. Use **Open Roth settings** to edit the plan. The **Back to…** button stays centered near the top as you scroll. It and the browser’s Back and Forward buttons return to recent pages and their scroll positions. The app keeps nearby screens mounted for up to six steps back and three forward. Save important changes before switching plans or reloading.

## Run Locally

```bash
npm install
npm run dev
```

The development base path is `/` by default; the GitHub Pages build can set `VITE_BASE=/retirementCalculator/`. The local URL is usually:

```text
http://127.0.0.1:5173/
```

## Start a plan and find settings

With no saved plans, the planner opens **Plan setup**. Enter your household, ages and a few round amounts, then choose **See my first answer** for a rough result on Summary. To enter everything yourself, choose **Continue to Basics**. Balances, income and expenses then start at zero. Review the default growth, inflation and other assumptions. Choose **I’ve reviewed this. Continue** to work through the seven sections, then **Save plan** to keep the plan and checklist in this browser. You can also import a plan or explore the separate sample. An active saved plan reopens automatically. **More → Set up a new plan** returns to the starting screen.

Choose **Search** in the header or press Ctrl+K, Command+K or / outside a text field. Try “Roth”, “401(k)”, “required minimum distributions” or “Social Security”. Each result identifies the surrounding area and explains what you can do there. Select a result or use the arrow keys and Enter. Escape closes search. Search uses local labels and a financial vocabulary. It never sends queries to a service.

## Decision tools

**Retirement decision center** highlights the open plan’s funding gaps, income assumptions, withdrawal timing and costs. The prompts link to the relevant settings, projection year or test. **Scenario ideas** uses fixed rules to test one change at a time with the existing projection engine. Review the annual path and financial notes, save an independent copy or explicitly apply the change to the working plan.

**Find the smallest changes** tests a minimum ending savings goal in today’s dollars after covering projected bills. Select whose dates can change and set maximum extra work years, monthly spending cuts and Social Security delays. Zero locks a setting. The search tries whole years and $50 monthly steps within the displayed limits, up to 984 combinations including the open plan. Detailed budgets protect essential amounts. Check the salary and contribution assumptions for extra work years. Pension dates and separately entered survivor spending stay fixed.

The ranking can protect spending or the retirement date first. It then prefers fewer changes, a smaller sum of changes relative to each limit, and higher ending savings. The table includes alternatives that can fall short. The best tested option depends on these bounds and projected returns. Use the market tests to explore uncertainty.

**Stress tests** supports individual or combined setbacks, a range of up to 11 test values, and a comparison of 2–10 annual returns in forward and reverse order. The return sequences are previews. Saved plans support a first-year override and a long-term return. The stress lab’s matched markets retain an explicit first-year shock and use each plan’s own assumed returns with the same random draws.

**Spending guardrails** compares spending with and without the existing flexible spending rule. Inspect cuts by year, try a temporary first-year loss, or compare 500 matched markets. Saving or applying the policy keeps the rule and leaves out the temporary test loss. The standard steady-return projection continues to show uncut spending.

These tools run locally without any AI service or new network dependency.

## Retirement planning

All five pages under **Retirement planning** work locally. No service, account connection or AI is needed. Saved plans and plan exports include your budget and account labels, so use nicknames and keep exports private.

Open **Edit my plan → Spending → Everyday costs in retirement**. Choose **Per month** or **Per year** and enter essentials and extras at today’s prices. The full desired budget includes both. Choose **All of retirement** to set a category’s start or end age. Both ages count. Clear both fields to cover all retirement years. For couples, ages follow the primary person. Leave out healthcare, taxes, mortgage payments, debt payments, care and other bills already modeled elsewhere.

Each phase sets a percentage of both amounts until the next phase. The starting percentage is 100%. Changing the base annual amount scales all categories together before applying age limits and phases. A separate survivor amount takes precedence during survivor years. Automatic cuts can reduce only spending above the essential floor and preserve a separately entered survivor amount.

Choose a spending level in **Monthly preview**. Use **Compare 500 markets** to check how often the plan pays all bills at each level under the same simulated returns, without automatic cuts.

The bottom bar shows the draft. Choose **Apply budget** to update the current plan or **Save as new plan** to keep a separate copy. While the section says **Changes not applied**, **Save plan** saves the current plan without the draft. Restoring the previous annual amount keeps the last applied categories for later use.

**Accounts** lets you name accounts and institutions within each existing balance group. The projection still uses one total and one set of rules per group. Review basis and contribution settings when changing totals. After editing a total directly in Savings, use **Reconcile** to bring its breakdown up to date.

**Tax dashboard** includes employee payroll tax and salary tax. The retirement breakdown uses years with full component data. Compare plans and Roth explorer report income tax and penalties separately from payroll tax. **Healthcare** shows net medical expenses, care, coverage periods, Marketplace assistance, Medicare surcharges and HSA payments. Both dashboards link to annual details and use the selected dollar basis.

**Roth explorer** compares a set of conversion schedules and lets you enter annual targets for each retired person. Choose a ranking goal, inspect annual differences or run matched markets before applying a schedule or saving a copy. The ranking covers the tested candidates only. Applied targets stay fixed in today’s dollars by age. Recheck them after changing dates or assumptions. Clear a schedule in Roth settings to return to manual amounts.

## Scenarios and forecasts

**Scenario center** manages independent copies saved in this browser. Select a base to protect its financial inputs. With the base open, saving edits creates a new plan. Release the base to allow overwrites or deletion. Duplicating a saved entry uses its saved numbers. To include unsaved changes, choose **Save working plan as new**. Archived plans can be restored. Notes and archive status belong to the local library and are excluded from individual plan exports.

**Economic forecasts** previews different rates throughout the open plan. Expected uses the working inputs unchanged. Conservative and Optimistic are editable sensitivity tests. Custom starts with Expected. Applied forecast edits last for the working session. To keep a preview, save it as a separate plan before switching plans or reloading. Its effective rates then become that copy’s Expected values. Non-rate edits such as moving retirement on the timeline change the working plan even during a preview.

Social Security follows the original inflation index unless a separate annual increase is entered. Home appreciation is optional. It adjusts future net sale proceeds by the change in the supplied home value, with a floor of zero. Leave home value at zero if your proceeds already include expected appreciation. Saving a forecast captures the adjusted proceeds as a fixed future amount.

**Financial timeline** links projected milestones to their settings and the full annual breakdown. **Stress tests** shows individual and combined setbacks. Save the result as a separate plan to compare it later. A first-year return override applies to the first projected retirement year before fees. Simulated markets and explicit return paths use their own returns instead. Remove an override on the Stress tests page.

## Compare two to four plans

Open **Scenarios → Compare plans**, or select plans in **Scenario center**. You can include the current draft or forecast preview. Changing selections leaves saved copies intact. Choose a comparison target to see differences against Plan A. The explanation reconciles cash flows to the ending balance difference. Growth and other effects includes timing, fees, interactions, and rounding. It does not isolate the causal effect of each setting.

The summary and chart use each plan’s steady returns. The tax total includes the full modeled income tax in working years, including salary tax, and excludes payroll tax. The annual table aligns by calendar year. A dash indicates a missing value or a comparison with different time periods.

Choose **Run 500 matched simulations** to test paying all bills without flexible spending cuts. The selected market source supplies all plans with the same annual investment returns before fees and the same cash rate. Each plan retains its own inflation, fees and retirement dates. The market source’s first retirement sets the year when its expected return changes. This test uses a single portfolio return and a repeatable seed of 721. The results can differ from a standalone test with different market assumptions.

Use **More → Save as PDF** on the comparison screen to print the selected comparison and annual figures.

## Ask AI Chat

Ask AI requests permission before sending a question, up to four recent messages, selected financial inputs and summary metrics to the configured backend and OpenAI. Review the data shown in the chat panel. Names, plan notes and detailed annual projections are excluded. The chat can propose edits for review and confirmation.

For local development:

1. Copy `.env.example` to `.env.local`.
2. Set `OPENAI_API_KEY`.
3. Optionally set `OPENAI_MODEL`; the default is `gpt-5.4-mini`.
4. Run `npm run dev`.

The local Vite dev server handles `POST /api/chat` and keeps `OPENAI_API_KEY` server-side.

For production, follow [private chat deployment](CONFIG_SETUP.md#production-chat). The supplied Cloudflare function requires an access code and a D1 quota binding. On GitHub Pages, Ask AI stays hidden until you set the repository variable below to your private backend URL. Keep secrets outside all browser bundles.

```text
VITE_CHAT_API_URL=https://your-backend.example.com/api/chat
```

Provider-specific server code lives in `server/llmProviders/` so Anthropic/Claude or another provider can be added later without rewriting the chat UI.

## Verify Changes

```bash
npm test
npm run lint
npm run build
```

`npm run build` may print Vite/plugin deprecation and chunk-size warnings. Those are build-tool warnings, not calculation failures.

The Node test suite includes the engine diagnostics available from **Test the calculator** (Your information → Special situations). See the [verification report](docs/UNIFIED_AUDIT_VERIFICATION.md) for the longer scenario and annuity checks.

## Calculation Model

The projection engine models:

- Individual and married-couple plan modes. Individual mode preserves the
  original flat input model; married-couple mode adds separate spouse ages,
  retirement dates, retirement accounts, contribution strategies, pensions,
  healthcare costs, Roth conversion targets, RMD timing, and Social Security
  claim ages while keeping cash, taxable brokerage, debt, lifestyle spending,
  taxes, and risk assumptions at the household level.
- Federal ordinary-income and long-term capital-gain brackets through 2027, then projected values.
- NY state income tax, including Social Security exclusion and a simplified retirement-income exclusion.
- Taxable Social Security using provisional-income rules.
- Roth conversions and tax gross-up through an iterative solver.
- RMDs using uniform or qualifying joint-life divisors and a starting age derived from the selected age and start year unless overridden.
- Inherited BCO accounts in Individual mode, including explicit 403(b)/TSA versus IRA plan type, life-expectancy or 10-year payout rules, contract-specific final distribution dates, no-charge endorsement selection, and termination after full distribution.
- 401(k) employee, catch-up, annual-addition, and HSA contribution caps.
- Medicare IRMAA using dated Part B and Part D surcharge tiers and the income record's filing status.
- ACA premium subsidy estimates with the 2026 return of the 400% FPL cliff under current law.
- HSA withdrawals against healthcare spending.
- Explicit unmet cash-flow tracking so a plan can fail even if restricted assets remain.
- Monte Carlo runs using the same deterministic tax/RMD/conversion engine with randomized returns.

## Married-Couple Mode

Use “Who is this plan for?” under Your information → Basics to switch between Individual and
Married Couple. Both spouses remain alive through the horizon unless a death is
specified. Review survivor income, spending, filing status and account elections
in the [household assumptions](docs/HOUSEHOLD_RULES.md). Estate settlement
requires separate analysis.
Individual mode supports explicitly configured inherited BCO accounts; a
contract-specific age-72 deadline is not assumed for every inherited account.

In couple mode, cash, taxable brokerage, taxable cost basis, debt, lifestyle
spending, returns, inflation, ACA settings, IRMAA/MAGI thresholds, and Monte
Carlo risk assumptions are shared household values. 401(k)/403(b), Traditional
IRA, Roth IRA, HSA, contributions, part-time income, pensions, Social Security,
RMDs, Roth conversions, and healthcare costs are spouse-specific.

Couple reports show household totals first. The year-by-year table adds an
owner-detail breakdown for spouse-specific pension, Social Security, RMDs,
retirement-account withdrawals, HSA use, and Roth transfers. Employer-plan
labels are configurable in each spouse section, defaulting to 401k for the
primary person and 403b for the spouse.

Married-couple cash-flow reports also include a spendable-cash ledger. Pension,
Social Security, part-time income, and account withdrawals are cash sources
available for spending. Roth conversions are displayed separately as
account-to-account transfers, not spending cash.

See the [account rules](docs/ACCOUNT_RULES.md) for limits on transfers and basis adjustments.

## Default Values And Privacy

This repository is **public**, and the production site is built directly from
source on every push (see [Deployment](#deployment)). That means the built-in
defaults are not private:

- `DEFAULT_INPUTS` (and the `src/config/*.json` examples) ship in the public
  bundle, are what every first-time visitor sees, and are exactly what the
  **Reset to defaults** button loads.
- **Keep these values generic and illustrative — never commit real personal
  balances, incomes, or account details.** The current defaults are round
  placeholder figures meant only to make the charts render something on first
  load.

Save stores your plan in this browser. Anyone with access to this browser
profile or an unprotected backup could read it. Password protection applies only to the downloaded backup file. Ask AI sends selected plan data
when you consent and submit a question. See [Ask AI Chat](#ask-ai-chat).

The files in `src/config/` are reference/example data only at the moment. They
are not loaded by the active React app unless a config loader is reintroduced,
but they are still public — keep them generic too.

## Deployment

`.github/workflows/deploy.yml` deploys to GitHub Pages on every push to `main`.
The workflow requires `npm run lint`, `npm test` and `npm run build` before publishing the freshly built `dist/`
output — it does **not** serve the committed `docs/` folder. Because the bundle
is rebuilt from source, whatever lives in `DEFAULT_INPUTS` at build time becomes
the public default for all visitors. Do not hand-edit the minified bundle;
change `src/` and let the build regenerate it.

## Not Financial Advice

This tool is for planning and sensitivity analysis. It simplifies tax law, investment returns, healthcare costs, household details, and account rules. Verify material decisions with a CPA, CFP, or other qualified fiduciary.

## Financial regression checks

```bash
npm test
npm run lint
npm run build
```

Tests import the production engine directly. They include all internal diagnostics, the audit reproductions, boundary cases, equivalent individual/couple inputs, scenario round trips and money-conservation cases. Passing tests does not certify a retirement plan.

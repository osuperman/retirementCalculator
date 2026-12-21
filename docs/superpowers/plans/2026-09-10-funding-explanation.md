# Year-specific retirement funding explanation

**Goal:** Explain actual annual funding choices beside the cash-flow chart and in Year by year.

**Architecture:** Capture optional, read-only funding metadata immediately before retirement withdrawals execute. A pure presentation model turns recorded available balances, required amounts, withdrawals, income, and policy into explanations. Reuse one React component in both views and share the existing selected year.

**Tech stack:** React, existing CSS tokens, Node test runner.

## Decisions
- No change to account selection, tax formulas, reserve enforcement, inputs, or persistence.
- Enable metadata only for the active deterministic projection; avoid extra work in Monte Carlo and spending solvers.
- Show actual account availability after conversion allocations, required distributions, and separate HSA/SEPP amounts without double counting.
- Explain both individual and couple policy transitions, owner order, reserve overrides, inherited deadlines, surplus, and shortfall.
- Label user settings, modeled requirements, and preset priorities explicitly. Do not imply tax optimization or statutory certification.
- Keep generic retirement education, but point readers to the year-specific explanation and correct the misleading cash-strategy descriptions.
- Visual thesis: a compact, readable ledger with restrained purple accents and thin dividers, matching the existing planner.
- Interaction: year picker and chart selection update one explanation; expandable account detail shows skipped accounts; all actions work by keyboard.

## Tasks
- [x] Capture pre-change financial outputs for representative individual/couple scenarios.
- [x] Add optional funding snapshots in the two retirement branches of src/finance/engine.js, with presentation helpers in src/ui/fundingModel.js.
- [x] Test source conservation, required-vs-additional splits, policy transitions, protected reserve, inherited final payout, HSA, SEPP, couple working plans, and failed calculations.
- [x] Add src/ui/FundingExplanation.jsx and CSS. Integrate chart/year selection and settings link in src/App.jsx.
- [x] Run before/after preservation comparison, full tests, lint, build, and browser checks at desktop/mobile widths.

## Validation
- Pre-change vs final: every financial field and summary identical across 14 scenarios and 296 annual rows after excluding the new optional metadata. Runtime trace-on vs trace-off preservation remains covered by tests.
- 62 tests pass, including ten new funding tests and all 172 existing production diagnostics. Lint, production build, and diff check pass. Existing Vite plugin/chunk-size warnings remain.
- Direct account-boundary probes check every sequential policy against the actual individual and couple withdrawal functions. Proportional probes check balance weights after required distributions.
- Browser: choosing 2056 displays age-75 RMD amounts; clicking age 80 selects 2061. Year by year shares the selection. Today's dollars displays 60000 lifestyle and 18000 healthcare for the default first retirement year. Settings link lands at Cash Strategy with its heading visible.
- 1440px desktop and 390px mobile inspected visually; no mobile horizontal overflow. Couple account labels and skipped-account reasons verified.
- Added Salary to the couple chart and tooltip income group because those wages already fund retirement in the engine and must be visible alongside the new ledger.
- Corrected cash-strategy blurbs and the generic claim that Roth stays untouched. Preserved the surrounding educational section.
- Concurrent compact-table/sidebar edits belong to the separate Compact year-by-year detail task and were preserved. Temporary lint/build failures during that task's edits cleared on recheck.
- Native PDF pagination was not verified. Print hides the chart's duplicate explanation and retains the selected-year explanation.
- No commit, push, or deployment performed for this feature in this task.

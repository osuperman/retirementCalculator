# Run the full financial audit

Use this procedure whenever the user asks for a full financial audit. Start with the current application and repeat the independent review, even for calculations that have not changed. Keep proposed financial corrections separate until authorized.

[Calculation register](register.md) · [Corrections and rerun](2026-12-29-followup.md) · [December 29, 2026 findings](2026-12-29.md) · [Previous audit](../UNIFIED_AUDIT_VERIFICATION.md)

## Reproduce the automated checks

Use the locked dependencies in a clean checkout with Node 22 or later. On a fresh machine, install them and the Chromium build for Playwright.

```sh
npm ci
npx playwright install chromium
```

From the project root, run the entire automated financial audit with one command.

```sh
npm run audit:finance
```

To include unrelated interface workflows as well, use `npm run audit:finance -- --all-browser`. Use `CHROMIUM_PATH` for an existing compatible browser executable or `PLAYWRIGHT_BROWSERS_PATH` for an existing Playwright browser directory. Browser tests start fresh isolated profiles. Use only fictional plans. Never upload personal plan files.

Each run writes a new UTC timestamped folder under `audit-runs.local/`, ignored by Git. Inspect `summary.json`, the arithmetic inventory, per-stage logs and the isolated build. The audit runs the Node test suite from `npm test` with a machine-readable TAP reporter, `npm run lint`, `npm run build`, `scripts/replay-audit.mjs`, `scripts/verify-annuity.mjs` and the financial browser scripts listed in [the runner](../../scripts/financial-audit.mjs). A failed build prevents browser checks against stale output. If the checkout changes, repeat the run. Compare the same seed, scenario, model version and dollars before attributing a change to a fix.

**A nonzero exit means hold release.** An assertion with a TODO runs and records the discrepancy. Ordinary Node test totals show it separately, even when the normal test command exits successfully. The financial audit rejects any TODO, skip, cancellation, missed totals, failed stage or expired source review. Do not delete, skip or relax a regression to release. Confirm the original failure, correct the root cause after authorization, then remove the marker with the original expectation intact. Review the raw comparison before updating any expected value.

## Repeat the independent analysis

1. Record date, revision, source changes and local or deployed scope. Preserve unrelated work. Capture the starting view, inputs, assumptions and output with the sample and a simple independent household. Include the first retirement year, taxes, balances, amounts unpaid, and any reliability warnings.
2. Regenerate the inventory with `npm run audit:inventory` or use the audit output. Trace each figure from editor, Quick edits, default, migration and import through validation, model, solver and worker to every display, export and save path. Identify duplicate formulas, stale results, sign and unit mistakes, hidden rounding and missing-value substitutions. Review tables and branches as well as arithmetic matches. Trace new computations outside src manually.
3. For every rule and year, open the original publication. Verify filing status, location, owner, age, coverage dates, thresholds and effective dates. Record the URL, edition, table or lines and date consulted. Recheck cases on both sides of each cutoff. Label future assumptions, user estimates, exclusions and unknown facts. Use the source schedule in [the register](register.md).
4. Independently establish expected answers before running the implementation. Use official worked examples, hand ledgers, or a separate implementation with independently supplied inputs and constants. An old application extract or agreement between screens can show consistency only. Define the tolerance before comparing. Preserve raw evidence for every discrepancy.
5. Check single and joint households, staggered retirement, survivor transitions, working and retirement years, partial months, missing versus zero, inflation and deflation, losses, withholding, assistance cliffs, protected cash and exhausted accounts. Reconcile opening value, inflows, expenses, taxes, debt, transfers, fees, basis and closing value each year. Test both a meaningful change and a no-effect control.
6. Reconstruct small searches exhaustively. Verify ranked options meet the same funding rules as the underlying projection. Test multiple solutions, unresolved calculations, failed simulations, sampled distributions, fixed seeds, historical data and boundary equality. Verify failed paths cannot become a recommendation.
7. Inspect the running app and production build with fictional plans. Confirm Summary, comparisons, annual detail, charts, reports and exports match independent figures. Edit, cancel, apply, save a copy, reopen and reimport. Check both owners and the original plan. Run the additional interaction and accessibility checks in AGENTS.md for interface changes.
8. Record a new dated report in this directory. Include severity, affected inputs and years, expected and actual numbers, decision impact, source, cause, proposed fix and test ID. Count verified examples, failures, partial coverage and untested areas explicitly. List simulated and skipped work, compare previous findings and preserve earlier reports. State the release decision, location of evidence and any remaining uncertainty.

## Keep future calculations reviewable

For each new or changed calculation, add an ID to the register or the relevant linked section. Include purpose, code symbol, inputs, formula, units, timing, assumptions, dated sources, limitations, expected example, tolerance and executable test name. Use independent test values. If no statute applies, identify the model convention and show the accounting identity. Update this procedure when the build, browser, source or test layout changes.

[The workflow](../../.github/workflows/financial-audit.yml) runs on pull requests, branch pushes, manual dispatch and Mondays at 10:23 UTC. [Pages](../../.github/workflows/deploy.yml) invokes the same checks for main and manual deployment. Its build depends on a successful audit. The workflow runs every browser test and retains synthetic evidence for 30 days. A change in finance code or detected arithmetic in other source files requires accompanying documentation and tests. GitHub compares each push or pull request with the version before it. On your computer, the audit compares your files with the last push to main, including edits you haven’t committed. Set `AUDIT_BASE` to a full commit ID to compare with another version. This is a coarse change check. It cannot judge whether an example is independent or covers the revised rule. Review both in the change itself. A schedule reruns the stored expectations. A reviewer must still consult current authorities.

These workflows take effect after publication. Local verification does not confirm a hosted workflow or any live deployment.

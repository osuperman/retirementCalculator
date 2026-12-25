# Planner usability review

## What changed

The review covered plan setup, all 24 workspace destinations and the six sections within Your information. It used synthetic plans. No saved customer plans or live AI calls were used.

| Area reviewed | What could cause confusion | Change |
| --- | --- | --- |
| Plan setup, Your information and Accounts | A new user faces a long list of tools before adding balances or income. A partial Social Security age could leave the projection empty. | Beginner groups eight frequent destinations first. Settings guides explain what to enter. The age field keeps incomplete edits local, and the year view handles an empty projection. |
| Summary, Year by year and Financial timeline | A large ending balance can be hard to reconcile with an unpaid bill earlier in the plan. | Open Explain my numbers, jump to the first unpaid bill, and inspect that year. Four Summary metrics have direct links to the relevant calculation. |
| Retirement budget, Home, care and big costs, and Spending guardrails | Monthly and annual amounts can be confused and a cost can appear in multiple places. | Guides distinguish the different budgets, separate costs and previews. Spending explanations separate bills, tax, income, withdrawals and any gap. |
| Tax dashboard, Healthcare and Roth explorer | A cost, a payment source and a transfer can look like three separate expenses. | Use the topic-specific explanations, definitions and the existing Roth walkthrough. |
| Retirement decision center, Ways to improve your plan, and Retire sooner or spend more | A tested change might be mistaken for an edit to the open plan. | Guides explain how to check alternatives and keep a separate copy. Explain my numbers always describes the open projection. |
| Scenario center, Compare plans and Economic forecasts | Saved scenarios can differ from an unsaved preview. | Guidance identifies the source of each comparison. The view preference is stored separately from plan inputs. |
| What if markets fall? and Stress tests | A fixed shock and the share of simulated paths that cover expenses answer different questions. | Page guides distinguish the tests. The market breakdown uses current results and explicitly shows incomplete cases. |
| Annual action plan, Plan history and Retirement reports | Users need to know what stays on this device and what can appear in reports. | Guides explain saved entries and exports. Existing private notes stay out of the report. |
| Estate and legacy and Property and debt | Property equity, outstanding debts and money available for spending are different amounts. | Local definitions and year-end explanations identify what the portfolio includes. |

## Interaction checks for future releases

1. Open the sample. Switch views and check that the Summary values stay identical. Open More planning tools in Beginner and follow a link. Switch back to Advanced. Save and reopen the sample in an isolated browser to check that the view preference survives.
2. In Income, select the whole Social Security age, clear the field and type 6. Pause before typing 5. The page must stay open, and the saved value must be 65 after saving. Try the arrow buttons, 62, 70, an empty field, 61 and 71. Check both people in a couple plan. In Try changes check the paired numeric field and slider.
3. Temporarily enter an invalid current age. Year by year should show a review prompt without a rendering error. Restore the field and verify that yearly figures return.
4. Use the keyboard to open search. Search for Roth and confirm that the settings and analysis pages still precede definitions. Search for “What is IRMAA?” and open the definition, a related term and a planner link. Use Escape to close a dialog and check focus.
5. Open Explain my numbers from Income. Compare the first payment and a later year. Use Inspect to open that year and Back to return. Repeat from the tax and account tabs. Confirm that switching dollar display changes the basis shown in explanations.
6. Start a custom Roth schedule, open Roth settings, then return. Check the scroll position, amount, rate and open controls. Check browser Forward and Back. Repeat at phone width.
7. Review the report print preview. The guide, view controls and return bar should stay off the printed pages.

## Scope and limits

Edge checks exercised mobile and desktop layouts, keyboard navigation, focus, dialog dismissal and return links. The default screens were checked for horizontal page overflow and missing accessible names on common form controls. Wide tables can scroll inside their own panels. Responsive browser checks do not establish screen-reader compatibility or replace testing on physical phones.

The glossary and guides use local reference text. Explanations use projected rows, existing benefit functions and available market-test results. No additional AI service or account connection is used. A matching regression baseline checks for unintended calculation changes. It cannot establish whether any particular household’s projection will be accurate.

A regular plan export still excludes annual actions, balance history and snapshots. To keep those too, use the [complete backup introduced in Phase 7](COMPLETE_BACKUP.md).

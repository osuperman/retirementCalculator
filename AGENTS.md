# Retirement Planner

Before changing the interface, read [the project style guide](design/STYLE_GUIDE.md). The user chose Mile Markers, with white pages, light gray insets, road-sign green for actions and covered years, and red for years that fall short. Preserve that direction unless they request a change. Use the shared styles and existing components. Keep the guide and its [offline palette preview](design/palette.html) in sync with approved design changes.

Follow [the writing guide](design/WRITING_GUIDE.md) for labels, explanations, alerts, reports and examples. Keep language consistent across pages, search results and guides.

Preserve standalone operation, existing financial calculations, saved plans and workflows. Add no new AI features. Check the relevant interaction and accessibility cases in the guide before handing off UI changes.

## Private details

This repository is public. Never put the user's balances, income, spending, dates, names, workplace or other plan details in code, tests, documents, examples, pictures or commit messages. That includes totals worked out from their plan and anything they quote or show in a chat.

- When the user reports a problem with their own figures, reproduce it with a made-up plan. Use whole thousands, other ages and years, and names already in the tests.
- Take pictures of the sample plan or a made-up one, never the user's open plan. Look at every picture before committing it.
- Git runs [a check](scripts/check-private.mjs) before each commit and push. It reads `~/.retirement-planner-private.txt`, which stays on the user's computer. When the user shares a new private figure or name, add it to that file. Never copy the file into the repository.
- If the check stops you, replace the detail. Never skip it with `--no-verify`, mark a real amount as made up or approve a picture you haven't looked at.
- In a new clone, run `npm install`, then confirm that `git config core.hooksPath` prints `.githooks`.

## Financial accuracy

- When asked to **run the full financial audit**, follow [the audit procedure](docs/audit/README.md) against the current checkout. Run `npm run audit:finance`, independently recheck calculations and dated primary sources, and save a new dated report. Compare with the previous report. A passing test run alone cannot establish accuracy.
- For every new or changed calculation, including a displayed figure, update [the calculation register](docs/audit/register.md) and its relevant section. Document the formula, inputs, units, timing, assumptions, code location, dated sources, worked example, expected result, tolerance and test ID. Add or update executable tests in the same change. Include thresholds and a case where the change has no effect. Never derive the expected answer from production code.
- Keep a reproducing regression for every discrepancy. Show the failure before correcting it. Keep the independent expectation when removing a TODO. Do not release with unresolved audit failures. Report proposed changes to financial behavior for review unless the user already authorized them.

## Plan changes around the user's task

- Before editing, identify what the person wants to know, what they should see first and what they can do next. Capture the starting view and figures with a sample or fictional plan.
- Look for the same problem across the planner. Check shared components, search, navigation, Quick edits, reports and imports for related behavior or wording. Keep fixes within the requested scope and flag other issues.
- Lead with the answer and next action. Put longer explanations below. Place controls beside results when the available space allows. Keep feedback visible without moving the selected row or losing keyboard focus.
- Make editable fields recognizable before hover. Show current values and relevant warnings on closed sections. Match the form's person, units and time period. Distinguish missing entries from recorded zeros wherever the data allows.
- Check that the headline follows from the figures. Try a case where the change matters and one where it has no effect. For example, explain why a benefit cut changes nothing when the plan has no Social Security income.

## Verify the whole workflow

Apply the relevant checks before handing off a change.

- Inspect the running page and the built app. At 1536 × 780 and 1430 × 732, check what fits before scrolling with the menu open, Quick edits visible and a wrapped header. Check a phone while typing, larger text, keyboard navigation and print where relevant.
- Try a likely input mistake, leave the page and attempt to save. Make sure the correction leads to the exact field, explains the expected value and preserves other edits. Correct the entry, save and reopen the plan.
- Keep projections, previews, applied changes and saved plans distinct. Test canceling, applying and saving a copy separately. Verify the active plan, saved original and copy, including each person's values for a couple. Clear or flag outdated results after an edit.
- For app changes, run `npm test`, `npm run lint` and `npm run build`. Run the relevant `tests/*.browser.cjs` scripts separately against the build. For layout changes, compare figures, exports and save behavior using the same plan before and after.
- Report what changed for the user, any checks that were simulated or skipped and whether the result was verified locally or live.

Before finishing, ask whether the person can find what they need, understand it, see what to do next and tell what happened after they acted.

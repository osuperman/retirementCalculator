# Prompt: What if? pages on laptops

Copy everything below the line into a new coding session opened in this repository.

---

Improve the **What if?** pages in Retirement Planner for laptops. The answers sit too far down, below explanations and wide, mostly empty input areas. Put controls and results side by side and move longer explanations lower.

Read `AGENTS.md`, `design/STYLE_GUIDE.md` and `design/WRITING_GUIDE.md` first. The user asked for this change, including the style guide update in step 7.

**Check the branch first.** Run `git status`. If there are uncommitted changes to files listed below, stop and ask the user how to proceed. Otherwise start a new branch. Don't commit or push until the user asks.

This repository is public. Use the sample plan or made-up numbers in tests, screenshots and examples. Never use the user's real figures.

## Scope

| Page | Files |
|---|---|
| Retirement age & spending | `src/ui/ScenarioComparison.jsx`, `.css` |
| Market crash & other setbacks | `src/ui/StressLab.jsx`, `src/ui/StressAnalysis.jsx`, `src/ui/StressLab.css` |
| When to cut spending | `src/ui/SpendingGuardrails.jsx`, `.css` |
| Simulate different markets | `RiskAnalysis` in `src/App.jsx`, `RiskSummary` in `src/ui/AuditSummary.jsx` |
| Compare strategies | `src/ui/PlanningPanel.jsx`, `.css` |
| Find changes to try | Spacing only, in `src/styles/compact.css` |
| Menu | `src/ui/PlannerNavigation.css`, `src/styles/compact.css` |

- Leave Compare forecasts alone.
- Leave calculations, workers, test settings, saved data and what each button does alone.
- Add no dependencies and no AI features.
- Put laptop rules in `src/styles/compact.css` under `.compact-layout`. Keep the conditions in `src/ui/useCompactLayout.js` as they are.
- The menu and Quick edits change the space available, so window width isn't enough. Use the existing `workspace` container: `@container workspace (min-width: 900px)` for side-by-side layouts, unless a step gives another width. Below that, use today's stacked layout.
- Use the same markup on every screen. Where a step moves an element in the code, the new order also applies to large monitors and phones. Check that it reads well there.

## 1. Menu

“Retirement age & spending” fits on one line until it is selected. The bold text then wraps and moves the items below it.

Give a selected page inside a menu group the same font weight as the other pages in that group. The dark background and `aria-current` already mark it. Change both the regular rule in `PlannerNavigation.css` and the laptop rule in `compact.css`. Leave the group headings and the top-level pages as they are.

## 2. Retirement age & spending

- Under “Choose a budget and retirement age to compare with your plan”, use one short paragraph: “Choose any box to preview the difference. Budgets are in today’s dollars. Portfolio values are in future dollars.” Keep “Show today’s prices” at the end of it. When today's dollars are already selected, say that both are in today's dollars and leave the button out. Keep the shorter wording when the person has already retired, and the couple's note about whose age ends the plan.
- Remove the sentence about bar length and the separate pale green note. The paragraph and key cover them.
- Add one wrapper after the table, holding the preview, “If you change one thing” (still closed at first) and the key to the ✓, ! and ✕ marks.
- When the workspace is at least **1150px** wide on a laptop, show that wrapper as a 290px column at the right of the table. The preview comes first. With nothing chosen, it shows the current plan, using the wording `preview()` already has for it, without “Close comparison”.
- In that layout, choosing a box must not move any row. Hide the preview row inside the table. Mark the chosen box with its outline and a ✓ in the top right corner instead of the extra “Selected” line. Keep `aria-pressed`.
- At narrower widths, keep the table at full width and open the preview below the chosen row, as today. A side column there squeezes the boxes to about 155px and makes the table much taller.
- On laptops, remove the 96px minimum height of the boxes. Let their contents set the height.
- Only the visible copy of the preview should be announced to screen readers. “Close comparison” still returns focus to the chosen box.

## 3. Market crash & other setbacks

For the Setbacks view:

- Put the form in a 300px column at the left, with one setback per row, about 40px high. Fields open below their checkbox. Results go at the right.
- Make the form sticky below the header, using the same `top` and maximum height as `.setup-panel`. If it doesn't fit, let it scroll and keep **Run stress test** visible at its bottom edge.
- Before a test runs, fill the space at the right with a quiet panel: “Your results will appear here. Choose one or more setbacks, then run the test.” Show it only in the side-by-side layout. It is not a live message.
- Put the results in this order: heading with the Save button on the same line, the three main figures, the comparison table, the chart, the four smaller figures, the explanation and notes, the yearly table, then the 500 market test. Keep the “See [year] in your current plan” link with the notes.
- Show the “Compare with current plan” dropdown and “Save selected test as a new plan” only when there are two or more tests. With one test, there is nothing to choose.

`Impact` is also used by Test a range and Return order. Its new order, with the chart before the four figures, applies there too. Otherwise keep those two views stacked as they are, and make sure the new form rules don't reach them.

## 4. When to cut spending

- Put the first two sections side by side: the rule form at the left (280px) and the results at the right. Later sections, including the yearly table, keep the full width below.
- In the form, show the first sentence of the introduction, the current rule, the four fields in one column, then the buttons.
- Keep “Previewing a rule leaves your plan unchanged…” visible below the buttons.
- Move the rest of the introduction and the other two notes into a closed “How this test works” section at the end of the form. Keep their wording, including the versions for each market test and for a detailed budget.
- After an edit, “Preview the edited rule to see results and save changes” appears in the results column.
- Make the form sticky within its row, with the same limits as in step 3.

## 5. Simulate different markets

- Put the run button and its progress message on the heading line, at the right.
- Keep the explanation as one line of plain text below the heading.
- Put results in this order: the main answer with the three amounts beside it, the note that some details are estimates, the chart, “This test used”, how much each change would help, why the money lasted, then the remaining notes.
- “How much would each change help?” arrives about 15 seconds later. Keeping it below the chart stops the page from jumping.
- Move “How this test works” to the end of the panel, still closed.
- Warnings about an old test or missing details stay above the main answer.
- `RiskSummary` keeps its colors and its live announcement. On laptops, use 22px for its main line.

## 6. Compare strategies and Find changes to try

**Compare strategies**
- Remove “Comparing these options leaves your current plan unchanged.” The last line of the note at the bottom says the same, but only after a comparison runs. Add “Your current plan stays the same.” to the end of the description instead.
- Show that description as plain text without the green background.
- Put the plan picker and the two outcome lines in a 260px column, with the three figures at the right.
- Move “Things to check that could change these numbers” below the table.
- Highlight the table row that matches the chosen plan, and mark it in words for screen readers.

**Find changes to try**
- On laptops, reduce the space around “Where should I start?” and its introduction to about 8px. Change nothing else.

## 7. Page links, search and the guide

- `src/ui/pageLinks.js` finds sections of these pages by selector. Check every entry for `compare`, `stress`, `guardrails`, `strategies` and `risk`, and update any that the new markup breaks. Search opens the same sections.
- `src/styles/sections.css` styles these panels, partly through `:first-child` and direct child selectors. Check headings after any move.
- In `design/STYLE_GUIDE.md`, under **Compact laptop layout**, add short entries for the side-by-side What if? pages and their two minimum widths, the results order (answer, chart, then explanation), and the unchanged text weight of a selected page. No colors change, so `design/palette.html` needs no edit.

## Expected result

These were measured in the app with the sample plan at 1789 × 909, using temporary styles. Distances are from the top of the page. Treat them as a guide, within about 30px.

| Page | Before | After |
|---|---|---|
| Age and spending: last row ends | about 960px, off screen | about 810px |
| Setbacks: chart starts | 1,405px | about 600px |
| Cut spending: chart starts | 762px | about 400px |
| Simulate markets: main answer | 477px | about 290px |
| Simulate markets: chart starts | 1,385px | about 690px |
| Strategies: table starts | 765px | about 630px |

## Checks

1. Run `npm test`, `npm run lint` and `npm run build`. Note any failures that existed before you started.
2. Look at each page with the sample plan and a couple plan, and at a plan whose money lasts. Use 1789 × 909, 1536 × 780, 1280 × 720, 1440 × 1100, 1024 × 768 and 375 × 812.
3. Repeat at 1536 × 780 with Quick edits open, the menu collapsed, and unsaved changes that wrap the header to two rows. Sticky forms must stay below the header.
4. Age and spending: choose, change and close a box with the mouse and the keyboard. Rows must not move in the side layout. Check a person who has already retired, which leaves one row.
5. Setbacks: run one test, several tests and all eight. The run button must stay reachable. Check the plan with a first-year loss already set, which shows a notice above the form. Check Test a range and Return order.
6. Cut spending: edit a value, preview it, reset it and try both market tests.
7. Simulate markets: check before a run, during it, after it, after the plan changes, and when some tests can't finish.
8. Use “On this page” and search to reach every section.
9. Check extra large text, roomier controls, strong contrast, 200% zoom, keyboard order and print. Focus order must match the visual order.
10. `tests/compact-layout.browser.cjs` and the other browser tests need Playwright. If it isn't available, say so and don't add it.

Finish with screenshots of the five pages at 1789 × 909 and 375 × 812 using the sample plan, a list of changed files, and anything you couldn't check.

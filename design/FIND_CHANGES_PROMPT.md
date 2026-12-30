# Prompt: Find changes to try on laptops

An add-on to [WHAT_IF_LAYOUT_PROMPT.md](WHAT_IF_LAYOUT_PROMPT.md). Run it after that work is finished and committed. Copy everything below the line into a coding session opened in this repository.

---

Improve two tabs of **What if? → Find changes to try** in Retirement Planner: **Find the smallest changes** and **Scenario ideas**. When someone chooses an option in the table, the preview and chart that change are usually off screen, so the choice seems to do nothing. The search form is also much wider than its fields need.

Read `AGENTS.md`, `design/STYLE_GUIDE.md` and `design/WRITING_GUIDE.md` first. The user asked for this change, including the style guide update in step 5.

**Check the branch first.** Run `git status` and `git log`. The other What if? pages were changed on `what-if-layout`, including `src/styles/compact.css`. If that work is still uncommitted, stop and ask the user how to proceed. Otherwise build on a branch that includes it, and follow the patterns it set. Don't commit or push until the user asks.

This repository is public. Use the sample plan or made-up numbers in tests, screenshots and examples. Never use the user's real figures.

## Scope

- Change `src/ui/DecisionCenter.jsx`, `src/ui/DecisionCenter.css` and the What if? rules in `src/styles/compact.css`. Shared rules for `.dc-panel` in `src/styles/sections.css` also affect this page, so check them.
- Leave **Your priorities** as it is. The earlier work already adjusted its spacing.
- Leave the search, ranking, limits, calculations, saved data and what each button does alone.
- Add no dependencies and no AI features.
- Use the same markup on every screen. Put laptop rules under `.compact-layout`.

## 1. Results order

`Comparison` is shared by both tabs. Use this order in the code, so keyboard and screen reader order match what people see:

1. The search result heading and its summary (Find the smallest changes only), then any alert about projections that couldn't finish
2. The preview of the chosen option (`.dc-highlight`)
3. The comparison table
4. The chart and its yearly balances (`Path`)
5. The note about today's dollars, taxes and withdrawals

This order applies on every screen. When there are no options to choose, show the existing “Try allowing a larger change…” message in the preview's place.

- Choosing an option must not move the table. On laptops, give the preview enough minimum height for its usual text at that width. Longer text can still grow.
- On laptops, put “Save as new plan” and “Apply to current plan” on the preview's title line, at the right. Let them wrap below when space is short.
- Keep focus on the chosen table button. Keep `aria-pressed`, the `role="status"` message and the confirmation before applying.

## 2. Table

- On laptops, remove the extra cell padding around the option buttons. Rows are about 67px high because a 44px button sits inside padded cells. Aim for 45px, the same height for every row. Keep the buttons 44px high.
- The table always uses today's dollars, while the chart follows the dollar switch. Add a short “Today’s dollars” label at the top of the table, visible without scrolling. Keep the longer note in step 1. Don't change which dollars either one uses.

## 3. Find the smallest changes

Side by side on laptops, only when the `workspace` container is at least **1150px** wide. Below that, the table would need sideways scrolling, so keep the form above the results.

- Keep the heading and introduction across the full width. Shorten the space around them to about 8px.
- Put the form in a 280px column at the left with one field per row, and the results at the right with a 24px gap. For a couple, “Whose dates can move?” goes above the form in the same column.
- Give the results their own grid area that starts level with the top of that column. Set the row sizes explicitly, with the last row taking the remaining space. Otherwise the browser shares the height of the results between the rows and pushes the form far down the page.
- `SearchForm` is keyed by person. Keep the person dropdown outside it, or it will lose keyboard focus when it changes.
- In the code, put **Find changes** directly after the fields, followed by the notes about optional spending and missing salary, then “How changes are ranked”. Otherwise a narrow column pushes the button off the first screen. Progress and Cancel stay beside or below the button.
- Make the form sticky below the header, using the same limits as `.sg-rule form` in `compact.css`, and let it scroll if it doesn't fit.
- Before a search, show a quiet panel at the right: “Your results will appear here. Set your limits, then choose Find changes.” Follow the empty panel on Market crash & other setbacks. Show it only in the side-by-side layout. While a search runs or fails, show the existing message instead.
- Changing a field still clears old results, as today.

## 4. Scenario ideas and the summary box

- Keep Scenario ideas in one column. The new order and shorter rows are enough.
- On these two tabs, make the summary box at the top (`.dc-head`) shorter on laptops: about 60px instead of about 105px. Put “Current projection · today’s dollars” on the same line as the outcome, reduce the padding and keep the link at the right. Keep all its text. Leave the box as it is on Your priorities.

## 5. Guide

In `design/STYLE_GUIDE.md`, under **Compact laptop layout**, extend the What if? entry: Find the smallest changes uses a 280px form beside its results from 1150px, and the chosen option's preview comes before the table. No colors change, so `design/palette.html` needs no edit.

## Expected result

These were measured in the app with the sample plan, using temporary styles. Distances are from the top of the page. Treat them as a guide, within about 30px.

| At 1789 × 909 | Before | After |
|---|---|---|
| Smallest changes: preview of the chosen option | 1,342px | about 415px |
| Smallest changes: table | 874–1,292px | about 530–840px |
| Smallest changes: chart starts | 1,585px | about 910px |
| Scenario ideas: preview of the chosen option | 955px | about 365px |
| Scenario ideas: table | 487–905px | about 500–810px |
| Scenario ideas: chart starts | 1,224px | about 885px |

At 1536 × 780 the preview starts at about 440px and the table at about 550px, with no sideways scrolling. The chart still needs a short scroll.

## Checks

1. Run `npm test`, `npm run lint` and `npm run build`. Note any failures that existed before you started.
2. Look at both tabs with the sample plan, a couple plan, a plan that already covers its bills and one with a detailed budget. Use 1789 × 909, 1536 × 780, 1280 × 720, 1440 × 1100, 1024 × 768 and 375 × 812.
3. Choose each option with the mouse and the keyboard. The preview must be visible and the table must stay still.
4. Run a search, cancel one, change a field afterwards and set limits that give no options. For a couple, change the person and check that focus stays on the dropdown.
5. Repeat at 1536 × 780 with Quick edits open, the menu collapsed, and unsaved changes that wrap the header to two rows.
6. Save an option as a new plan, and start applying one, then cancel at the confirmation.
7. Reach all three tabs from “On this page” and from search. Your priorities must look the same as before.
8. Check both settings of the dollar switch, extra large text, roomier controls, strong contrast, 200% zoom, visible keyboard focus and print.
9. Add these cases to `tests/what-if-layout.browser.cjs` if it exists. It needs Playwright. If that isn't available, say so and don't add it.

Finish with screenshots of both tabs at 1789 × 909 and 375 × 812 using the sample plan, a list of changed files, and anything you couldn't check.

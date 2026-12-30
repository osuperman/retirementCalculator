# Prompt: everyday categories editor

Copy everything below the line into a coding session opened in this repository.

---

Improve the everyday categories editor in Retirement Planner: **Edit my plan → Spending → Everyday costs in retirement**. The **Apply budget** button is off screen at every laptop size, nothing shows that a change hasn't been applied, and each category takes too much room.

Read `AGENTS.md`, `design/STYLE_GUIDE.md` and `design/WRITING_GUIDE.md` first. The user approved all five changes below, including the style guide update.

Run `git status` and `git log` first. If someone else has uncommitted work in the files you need, stop and ask the user how to proceed. Don't commit or push until the user asks.

This repository is public. Use the sample plan or made-up numbers in tests, screenshots and examples. Never use the user's real figures.

## Scope

- The editor is `src/ui/RetirementBudget.jsx` and `src/ui/RetirementBudget.css`. The section heading is in `Spending` in `src/App.jsx`.
- Leave calculations, validation rules, saved data and the meaning of each button alone. Editing still changes only a draft until someone chooses Apply budget.
- Leave **Annual spending by age**, the 500-market comparison and the spending phase fields as they are.
- Add no dependencies and no AI features.
- These changes apply at every screen size, not only under `.compact-layout`.

## 1. Keep Apply in view

Move **Apply budget** and **Save as new plan** out of the Monthly preview section into one bar at the end of `.rb-editor`. Make it `position:sticky` at the bottom of the screen while any part of the editor is in view. Have only one of each button on the page.

- At the left, show the draft and the difference: “Draft · $2,150 a month · $2,850 less than your current plan”. Reuse the numbers `BudgetPreview` already calculates. Name the level when it's “Essentials only”.
- Update it as people type. Don't announce every keystroke to screen readers: the preview already has `role="status"`, so the bar's total shouldn't have one too.
- When something needs fixing, show that message in the bar in place of the total and disable both buttons, as today. Keep the message beside the category too, with its current `aria-describedby` link.
- When the plan already uses this budget and nothing has changed, show “Your plan uses this budget” and disable Apply budget. Save as new plan stays available.
- When saved categories exist but the plan uses an annual amount, Apply budget must work without any edits.
- After applying, show the existing confirmation in the bar. Applying gives the editor a new `key` and rebuilds it, so move keyboard focus to the confirmation.
- Move the sentence “Apply budget updates the current plan. Save as new plan keeps a separate copy.” into the Monthly preview introduction.
- Keep the bar clear of the “Top / Scroll down” strip, which uses `--cue-height` on small screens, and of the phone's safe area. Add scroll padding so the bar never covers the field that has keyboard focus.
- Keep it to one line on laptops. On phones, put the total above the two buttons and keep it as short as possible.
- Leave it out of print.

Keep the Monthly preview section, its spending level choice and its `data-jump="apply-budget"` anchor, so “On this page” and search still work.

## 2. Show changes that aren't applied

- Treat the draft as changed when its categories, amounts, ages, phases or spending level differ from what the editor opened with. An empty new row or a switch between monthly and yearly entry doesn't count. Going back to the original values clears the change.
- When it has changed, show “Changes not applied” on the section heading, even when the section is closed. `SectionRow` already accepts a `check` label. Keep any existing check beside it. The heading's amount stays the current plan's amount.
- Drafts already survive moving to another page and back. Keep that.
- Add a `beforeunload` warning only while there are changes that aren't applied. Remove it when they're applied, undone or the editor closes for good. The app has no such warning today, so don't extend it to other edits.
- The editor is rebuilt when the plan's own everyday budget changes elsewhere, such as in Quick edits, Undo or a plan switch. That silently clears the draft. When it clears changes this way, say so in the bar: “Your plan's budget changed, so we cleared the changes you hadn't applied.” Don't show this after Apply budget.
- Leave **Save plan** as it is. It saves the current plan without the draft, so the label must stay after saving.

## 3. One line per category

When the editor is at least **600px** wide, use its existing container query to show each category on one line: category, essential, extras, ages, remove. A working set of columns at 651px was `minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr) 124px 44px` with 8px gaps.

- Show the column names once above the first row. Keep a full accessible name on every field, such as “Essential ($) 2”.
- Aim for about 56px from one category to the next.
- Replace the Remove text with a trash icon from `lucide-react`, already installed. Keep the 44px target, the “Remove category 2” name and a tooltip. Keep it disabled when only one category remains, and keep the current focus behavior after adding or removing.
- From 411px to 599px, use two lines: category, ages and remove, then the two amounts. At 410px and below, stack the fields. Show the field labels in both.
- Long category names mustn't be cut off. Check “Vehicle insurance and upkeep” at each width.

## 4. Ages only when needed

- In place of the two age fields, show a button that says “All of retirement”, or the ages when set: “Ages 65–80”, “From age 65” or “To age 80”.
- Choosing it opens From age and To age on a line below that category and moves focus to From age. Use `aria-expanded` and `aria-controls`. Choosing it again closes them.
- Clearing both ages means all of retirement, as today.
- If two entries for a category overlap, open the ages for the one with the problem, so the message never points to a hidden field.
- Include the category's name in the button's accessible name. For a couple, keep the note that ages are the primary person's.

## 5. Shorter introduction

- Put **Per month / Per year** on the “Everyday categories” heading line, at the right, before the “In use” label. Keep its “Enter amounts” name.
- Shorten the introduction to: “Enter today's prices. Essentials and extras are added together.” The ages button explains itself, and the rule about overlapping ages appears when it matters.
- Make the panel about the plan's annual amount more compact, with **Remove annual amount** at the right of its title when it fits. Keep its text.
- Keep the note about healthcare, housing and loans below the categories.

## 6. Guides and tests

- In `design/STYLE_GUIDE.md`, under **Interaction patterns**, add: when an editor has its own Apply button, keep it in a bar that stays in view, show the draft total beside it and label the section “Changes not applied” until it's applied or undone. No colors change, so `design/palette.html` needs no edit.
- Check `src/ui/pageGuides.js`, `src/ui/pageLinks.js`, `src/ui/sectionHints.js` and `README.md` for descriptions that no longer match.
- `tests/entry-conflicts.browser.cjs`, `tests/personal-inputs.browser.cjs` and `tests/year-costs.browser.cjs` use this editor. The first fills “From age 2” directly, so it will need to open the ages first. Update steps that changed, but don't weaken what they check.
- Put the check for a changed draft in a small function and add a unit test: unchanged, edited, edited and put back, an empty row, and a monthly to yearly switch.

## Expected result

These were measured in the app with the sample plan and made-up categories. The one-line row was tried with temporary styles at 1366 × 768. The bar was not tried.

| | Before | After |
|---|---|---|
| Height of one category at 1366 × 768 | 278px | about 51px |
| End of the category list, eight categories at 1366 × 768 | 3,156px | about 1,200px |
| Apply budget, one category at 1789 × 909 | 1,167px | always in view |
| Apply budget, eight categories at 1366 × 768 | 3,639px | always in view |

## Checks

1. Run `npm test`, `npm run lint` and `npm run build`. Note any failures that existed before you started.
2. Use the sample plan, a blank plan, a plan with categories in use, one with saved categories that aren't in use, and a couple plan. Try one, eight and 20 categories.
3. Check 1789 × 909, 1536 × 780, 1366 × 768, 1280 × 720, 768 × 1024 and 375 × 812. The bar must stay in view while you scroll the editor, and stop at the end of it.
4. Edit an amount, close the section, visit Income and return. The label and your entries must still be there. Save the plan and check that the label stays. Then try to reload the page.
5. Change the everyday budget in Quick edits with a draft open. Check the message and that nothing was applied.
6. Apply a budget. Check that the plan's amounts match what the same entries gave before this work, and that Undo still works.
7. Add, remove and overlap categories using only the keyboard. Focus must stay visible and never sit behind the bar.
8. Check extra large text, roomier controls, strong contrast, 200% zoom, the on-screen keyboard on a phone and print.
9. Browser tests need Playwright. If it isn't available, say so and don't add it.

Finish with screenshots at 1366 × 768 and 375 × 812 using the sample plan and eight made-up categories, a list of changed files, and anything you couldn't check.

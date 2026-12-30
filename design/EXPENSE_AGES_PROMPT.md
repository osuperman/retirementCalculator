# Prompt: choose when an expense applies

This replaces step 4, “Ages only when needed”, in [EVERYDAY_BUDGET_PROMPT.md](EVERYDAY_BUDGET_PROMPT.md). Copy everything below the line into a coding session opened in this repository.

---

Make it easier to choose when an everyday expense applies in Retirement Planner: **Edit my plan → Spending → Everyday costs in retirement → Edit categories**. Each category shows its ages as a link, such as “All of retirement”. People click it expecting to select that choice. Instead it opens two blank age fields, with no sign that leaving them blank means every year. The wording also sounds odd.

Read `AGENTS.md`, `design/STYLE_GUIDE.md` and `design/WRITING_GUIDE.md` first. The user asked for this change, including the style guide update.

Run `git status` first. If a **When** menu already exists in `src/ui/RetirementBudget.jsx`, this work is done: check it against the steps below and fix only what differs. If someone else has uncommitted work in the files you need, stop and ask the user how to proceed. Don't commit or push until the user asks.

This repository is public. Use the sample plan or made-up numbers in tests, screenshots and examples. Never use the user's real figures.

## Scope

- Change `src/ui/RetirementBudget.jsx` and `src/ui/RetirementBudget.css`. The monthly calendar's edit window uses the same editor, so also update `src/ui/BudgetSourceDialog.css`.
- Leave calculations, validation rules and saved data alone. Each category still stores `from` and `to`, where `null` means no limit and `to` includes that age.
- Leave spending phases, Apply budget and the draft behavior as they are.
- Add no dependencies and no AI features.

## 1. A When menu on every category

Replace the ages link, and the panel it opens, with a native `select` labeled **When**. Reuse the Category menu's `.rb-choice` and `.rb-caption` styles so the two match.

| Choice | Stored ages | Fields below the menu |
|---|---|---|
| Every year | Both `null` | None |
| Starting at an age | `from` only | From age |
| Until an age | `to` only | Through age |
| Between two ages | Both | From age, Through age |

- Work out the choice from the stored ages, so existing plans open with the right one and nothing new is saved.
- Show the age fields directly below the menu, in the same column, whenever they apply. Nothing needs opening or closing.
- Say “Through age”, not “To age”, because that age is included.
- Name the menu for screen readers with its category, such as “When, Groceries, category 1”.

## 2. Fill in the ages

- When a choice needs an age that isn't set, start From age at the later of the current and retirement ages, and Through age at the plan's final age. Keep an age that's already set, and never start with From age later than Through age.
- The monthly amount in retirement must stay the same until someone edits an age.
- Keep focus on the menu after a choice, so arrow keys still work.

## 3. Editing and errors

- Clearing an age mustn't remove its field while focus is still in that category's When group. After focus leaves, match the menu to the ages that remain. For example, clearing From age in “Between two ages” leaves “Until an age”.
- If a category appears twice at the same age, show both age fields on the row with the problem and keep them there while it's being fixed. Keep the current message and its `aria-describedby` link.
- Keep **Edit ages** in the warning about ages outside the plan. It should focus the age that needs changing.
- Each row now has two menus. Code that moves focus after adding or removing a category must look for `[data-budget-category]`, not `select`.

## 4. Layout

Use the editor's existing container queries.

- **600px and wider:** one line with Category, Essentials, Extras, When and remove. Working columns were `minmax(0,1.5fr) repeat(2,minmax(0,1fr)) minmax(0,1.4fr) 44px`. Change the “Ages” column heading to “When”.
- **411px to 599px:** Category and remove, then the two amounts side by side, then When across the full width.
- **410px and below:** stack the fields, with remove beside Category.
- Limit the Category rules to direct children of the row, because the When menu shares its class.
- Keep 44px targets.

## 5. Guide and tests

- In `design/STYLE_GUIDE.md`, under **Everyday spending in retirement**, describe the menu, its four choices and the ages filled in from the plan. No colors change, so `design/palette.html` needs no edit.
- Update `tests/entry-conflicts.browser.cjs`, `tests/what-if-readiness.browser.cjs` and `tests/mobile-entry.browser.cjs`, which open the old link. Don't weaken what they check.
- Add checks that choosing ages leaves the monthly amount alone, that a cleared age keeps its field until focus leaves, that the menu then matches the remaining age, and that Edit ages focuses the right field. Check the amount before adding a blank second category, because the preview hides while a row is unfinished.

## Checks

1. Run `npm test`, `npm run lint` and `npm run build`, then the browser tests against the build. `summary-decisions.browser.cjs` was already failing before this work: it couldn't find the “alert to review” button on the phone Summary page. Report any other failure.
2. Try all four choices with the sample plan, a couple plan and a saved plan that already has ages. Apply, save and reopen, and check that the ages and amounts match.
3. Enter an age after the plan ends, a From age later than Through age, and the same category twice. Fix each one.
4. Open a category from the monthly calendar. Check Cancel and Apply.
5. Check 1536 × 780, 700 × 900, 375 × 812 and 320 × 800 for sideways scrolling and cut-off text. Also check extra large text and 200% zoom.
6. Use only the keyboard to choose, edit, clear and remove. Focus must stay visible.

Finish with screenshots at 1536 × 780 and 375 × 812 using made-up categories, a list of changed files, and anything you couldn't check.

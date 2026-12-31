# Prompt: section rows that show their answers

Copy everything below the line into a new coding session opened in this repository.

---

Improve the fold-out section rows on the **Edit my plan** pages of Retirement Planner. A closed row should show what the user has entered, so they can review a page without opening every section.

Read `AGENTS.md`, `design/STYLE_GUIDE.md` and `design/WRITING_GUIDE.md` first. The user asked for this change, including the style guide updates in step 7.

**Check the branch first.** Run `git status`. The laptop layout work (`compact-laptop-layout`) touches `src/App.jsx`, `src/ui/PlannerWorkspace.jsx` and the style guide too. If it is still uncommitted, stop and ask the user how to proceed. Otherwise start a new branch that includes it. Don't commit or push until the user asks.

## Scope

- Change the closed rows, their headings and their labels. Leave the fields inside each section, calculations, saved data, exports, routes and page order alone.
- Add no dependencies and no AI features.
- Leave rows that open an explanation, a table or a chart as they are. Examples are “How this test works”, “Annual breakdown (51 years)” and “Withdrawal order by phase”. These appear on Summary, Estate, What if?, tax, healthcare, Roth and comparison pages.
- Leave the **Review balances** view alone. It already shows an amount on every row.
- Keep `EditSummary` and its Edit button for single items inside a section: an inheritance, the combined credit card balance, HSA payments, Marketplace assistance, monthly pay and the estate assumptions.

## 1. One row design

Two kinds of markup draw these rows today:

- `Section` in `src/App.jsx:443`, a button that controls a panel
- Native `<details data-settings-title>` with a `<summary>`, in `src/App.jsx` (`Spending`), `src/ui/CashFlowPanel.jsx`, `RetirementHealthcare.jsx`, `WorkingBudget.jsx`, `AccountRules.jsx`, `AuditSummary.jsx` and `src/FinancialDetails.jsx`

Keep both. Search, Back and “On this page” rely on them. Create one small component, `src/ui/SectionRow.jsx`, for the content inside the button or summary, and use it in both. It takes a title, an optional description, an optional “Shared” label, a value, an optional second line and an optional check label.

- Title at the left, bold, as now.
- Value at the right in 16px semibold, with a second line in 14px muted text. Use tabular figures.
- “Not entered” and “None added” use muted text.
- The existing green arrow comes last. Every section row uses the arrow.
- Rows are at least 56px high.
- When the panel is narrow, put the value under the title, aligned left, with the arrow at the top right. Use a container query, because the panel is narrower than the window when the side panel is showing.
- Keep the value visible while the section is open. It updates as the user types.
- Use `data-money` and `moneyRole` for the text color of amounts, as the style guide describes.

**Accessibility.** The accessible name stays the title alone, because tests, search and “On this page” use it. Connect the description, value and check label with `aria-describedby`. `AccountRules.jsx` already follows this pattern. Don't make the value a live region. `data-settings-title` keeps the plain title.

Change these three section rows from `EditSummary` to the arrow: “Year your plan starts”, “Everyday costs and healthcare before retirement” and “Everyday costs in retirement”. Keep the “Update needed” message for older saved plans, shown as the check label.

## 2. What each row shows

Put the wording in one plain module, `src/ui/sectionSummaries.js`, so it can be tested without a browser. It reads the current inputs and returns the value and second line for a section. Reuse existing helpers such as `firstLifestyle`, `fmtMoneyFull`, `healthcareDates`, `mortgageYear`, `HOME_COSTS`, `withdrawalOrders` and `homeSaleFor`. Don't repeat any calculation.

The amounts below are examples.

**Basics**

| Row | Value | Second line |
| --- | --- | --- |
| Who this plan is for | Individual, or Couple | |
| Year your plan starts | 2026 | |
| Your ages, or one row per person | Age 45, retiring at 60 | Plan runs through age 95 |
| Growth and inflation | 6% before retirement, 5.5% after | Inflation 2.5% a year |

**Accounts & contributions, Edit balances & contributions view** (keep the descriptions visible)

| Row | Value | Second line |
| --- | --- | --- |
| Account balances | $900,000 total | 6 accounts |
| Shared account balances (couple) | $310,000 total | Cash and brokerage |
| Each person: account balances and contributions | $590,000 total | $24,000 a year in contributions |
| Cash reserve and withdrawal order | The chosen withdrawal order | $40,000 cash reserve, or No cash reserve |
| Workplace and HSA contributions | $24,000 a year | Includes $6,000 employer match |
| Additional contributions and account rules | $7,000 a year, or No additional contributions | |

**Income**

| Row | Value | Second line |
| --- | --- | --- |
| Income, or one row per person | $120,000 salary | Social Security $34,000 a year from age 67 |
| Pension (if you have one) | $18,000 a year from age 65, or No pension | |

For a couple, each person's pension is inside their income row. Mention it there when it is above zero. These values replace the “Active” and “Off” labels.

**Spending**

| Row | Value | Second line |
| --- | --- | --- |
| Everyday costs and healthcare before retirement | $52,000 a year | In today's dollars |
| Everyday costs in retirement | $60,000 a year | In today's dollars, or From categories, at the start |
| Healthcare before and after Medicare starts | $9,000 a year before Medicare | $6,500 a year with Medicare |
| Surviving spouse (couple) | $48,000 a year | In today's dollars |
| Home, mortgage and rent | $1,850 a month mortgage, or $2,100 a month rent, adding “from 2040 (age 59)” when rent starts later | $11,400 a year in home bills |
| Debts and loans | 1 loan, $14,200 owed | $410 a month, ends in 2029 |
| Additional properties | 2 properties | Name them if they fit |
| Care and one-time costs | $45,000 one-time cost in 2031 | Care costs from 2050, or No care costs added |
| Moving, state taxes and giving | Moving in 2040 | 3% tax rate in the new state |
| Investment fees and share in stocks | 0.5% a year in fees | 60% in stocks, when entered |
| Contributions we count this year | $24,000 of $24,000 | |
| Your budget month by month | The selected year and age | |

- Today, a yearly amount entered without categories reads “Review annual amount”. Show the amount.
- “Home, mortgage and rent” names everything in the section, in the order its groups appear. Use “No home costs entered” when it is empty. When both rent and ownership costs exist, show rent first and ownership costs second.
- For a couple, healthcare shows one line per person with their name, each with the before and with-Medicare amounts.
- Leave out a period that doesn't apply, such as costs before Medicare for someone already on it.

**Tax, Roth & HSA settings**

| Row | Value | Second line |
| --- | --- | --- |
| Tax and account details, for each person and the household | The check label from step 3, or Nothing to check | |
| Roth conversion settings | The schedule name, or No conversions planned | |
| Advanced tax settings | Withdrawals required from age 75 | Age set by law, or You changed this |
| Each person: required withdrawals and Roth conversions | The Roth value above | Withdrawals required from age 75 |
| Your tax return (couple) | 2 people | |

**Inheritances & other changes** (also shown for Things to check)

| Row | Value | Second line |
| --- | --- | --- |
| Inheritances | $80,000 in 2035, or 2 inheritances, $130,000 total | |
| Inherited retirement account / BCO | $125,000, or None added | |
| Market ups and downs | Spends less after a bad year, or Spending stays the same | |
| Possible spending and Social Security cuts | 10% spending cut after a 15% drop | 20% Social Security cut from 2035, or No Social Security cut |
| Privacy and calculator test | No value | |

These values replace the “Optional” labels. Only show the spending cut when “Spend less after a bad year” is on.

**Rules for every value**

- Tell a blank apart from an entered zero. A blank is “Not entered”. An entered zero is “$0 a year” or the matching “None” wording.
- Use entered amounts. Don't show a projected result unless the row is about one, as with “Contributions we count this year”. If the plan can't be calculated, leave out projected values.
- Say whether an amount is monthly, yearly or a total, and name the person in a couple plan.
- Keep each line to about 45 characters. Show the most important fact and leave the rest inside.

## 3. Rows that need attention

`buildReviewItems` in `src/ui/reviewModel.js` already lists what to check, with the person and fields. `ReviewContext` already shares it with the forms.

- Add a check label beside the title, such as “1 to check”. Use “Must fix” when an item is blocking. Use the warning colors, and keep the words.
- Map each field in `rules` to its section in `sectionSummaries.js`. Match the person as well, so one person's item never appears on the other's row.
- Count each review item once per row.
- Items with no matching field stay only in the Things to check list.
- Don't add new checks or change when a check appears.

## 4. Spending headings

- “Debts & Loans” becomes “Debts and loans”. The name is in `spendingSections.debts` in `src/ui/navigation.js`, and is repeated in `src/ui/pageGuides.js`, `src/ui/sectionHints.js` and several browser tests. Add the old name as a former name in `src/ui/searchCatalog.js`.
- In `src/ui/CashFlowPanel.jsx`, “Other settings and monthly breakdown” covers two different things. Rename it “Moving, giving and investment fees”. Add a new heading, “Check the numbers”, above “Contributions we count this year”, with the line “These show what we calculated. There's nothing to enter.”
- The cost dates and the timeline link stay where they are, above the new heading.

## 5. Spacing

The gap between a group's heading and its first row differs. “In retirement” has space before the line, while “Costs that can span both periods” and “Other settings” have almost none. Use the same 12px gap for every group, and 24–32px above each group heading. Put this in `src/styles/sections.css` with the other shared section styles.

## 6. Order of work

1. Build `SectionRow` and the summary module, and use them on Spending.
2. Run the checks below for Spending. Show the user screenshots at 1536 × 780 and 375 × 812, and wait for their go-ahead.
3. Extend it to the other five pages.

## 7. Update the guides

- `design/STYLE_GUIDE.md`, **Sections**: closed section rows show the current value at the right, with an arrow. Describe the check label and the narrow layout.
- `design/STYLE_GUIDE.md`, **Editable rows**: `EditSummary` is for single items inside a section.
- `design/WRITING_GUIDE.md`: add “Not entered”, “None added” and “1 to check”, and when to use each.

No colors change, so `design/palette.html` needs no edit.

## Checks

1. Run `npm test`, `npm run lint` and `npm run build`. Note any failures that existed before you started.
2. Add `tests/section-summaries.test.mjs`. Cover blank, zero, one and several entries, an individual and a couple, a plan with only a yearly amount, a plan with categories, and an older saved plan. Also check that every field in `rules` maps to a section.
3. Update the browser tests that depend on the old rows: `edit-summaries.browser.cjs` expects an Edit button on “Year your plan starts”, and `debts-rent`, `edit-summaries` and `entry-conflicts` use “Debts & Loans”. Search the other tests for “Optional”, “Active”, “Off” and “Review annual amount”. Change a check only where this design changed. These tests need Playwright, which isn't installed in this project. If it isn't available, say so and don't add it.
4. Look at all six pages in a browser with the sample plan, an empty new plan, a full plan and a couple plan. Use 1536 × 780, 1440 × 1100, 1024 × 768 and 375 × 812.
5. Type in a field and confirm its row updates without losing focus or closing the section.
6. Open sections from search, “On this page”, Things to check and Back. Each must open the right section with focus in the right place.
7. Check keyboard use, visible focus, extra large text, roomier controls, strong contrast, 200% zoom and print. Long names and seven-figure amounts must wrap without overlapping.
8. Confirm that opening and closing sections never marks the plan as changed.

Finish with screenshots of all six pages, a list of changed files, any wording you had to change from the tables, and anything you couldn't check.

# Prompt: Review balances on laptops

Copy everything below the line into a new coding session opened in this repository.

---

Improve the **Review balances** view of **Accounts & contributions** in Retirement Planner. On a laptop, the totals and help text fill most of the first screen, so the accounts start too low. Move the totals into a column at the right and start the accounts near the top.

Read `AGENTS.md`, `design/STYLE_GUIDE.md` and `design/WRITING_GUIDE.md` first. The user asked for this change, including the style guide update in step 6.

**Check the branch first.** Run `git status`. The section rows work on `section-rows` changes some of the same shared files. If it is still uncommitted, stop and ask the user how to proceed. Otherwise start a new branch that includes it. Don't commit or push until the user asks.

This repository is public. Use the sample plan or made-up numbers in tests, screenshots and examples. Never use the user's real balances, bank names or account numbers.

## Scope

- Change `src/ui/AccountManager.jsx`, `src/ui/AccountManager.css`, `src/styles/compact.css`, one selector in `src/ui/pageLinks.js` and the two number formats in step 5. `src/styles/sections.css` also styles this page, so check its rules.
- Leave calculations, saved data, exports, account order, Edit links and the Edit balances & contributions view alone.
- Add no dependencies and no AI features.
- Use the existing `compact-layout` class for the two-column layout. Its size and reading preference rules stay as they are in `src/ui/useCompactLayout.js`.
- On large monitors and phones, keep the totals above the accounts. Those screens get only the color key, the shorter help text, the arrow and the cents fix.

## 1. Page structure

Keep one white panel. Inside `.accounts-view`, use three parts in this order in the code:

1. The existing heading line: “Account balances” and “Edit cash reserve and withdrawal order →”
2. `.accounts-summary`: the opening date, the three totals, the color bar and its new key
3. `.accounts-list`: the help line with Expand all, any “Check” alerts, the account sections, the notes and the links at the bottom

Use the same markup on every screen, and change only the CSS for laptops. Don't render anything twice.

Moving these elements breaks selectors that expect direct children of `.accounts-view`. Update:

- `.accounts-view > .accounts-actions` in `src/ui/pageLinks.js`, used by “On this page” and search
- `.accounts-view > .accounts-change` and `.accounts-view > .accounts-alert` in `AccountManager.css`, including the narrow layout

The narrow rules use an unnamed container query that measures all of `.accounts-view`. Make `.accounts-list` its own container, so the rows respond to the width they actually have. Check that the totals still stack on phones.

## 2. Laptop layout

Add these to `src/styles/compact.css`, under `.compact-layout`:

- Two columns: `minmax(0,1fr)` for the heading and accounts, and 300px for the summary, with a 28px gap. The summary spans both rows.
- Panel padding of about 16px at the top and 24px at the left.
- A 22px panel heading.
- The summary uses `--surface-muted` and `--radius-card`, with 16px padding and no border. Make it sticky with the same `top` and maximum height as `.setup-panel` in that file, so it scrolls by itself if it doesn't fit.
- In the summary, put Account balances and Less credit card debt on one line each, with the amount at the right. Starting portfolio value comes last, below a heavier rule, in the larger display type.
- Closed account rows about 48px high. Keep every button at least 44px high.
- About 16px between account sections, and 8px above and below each section heading.

The first account should start at about 330px at 1789 × 909 with no notices showing. It started at about 610px before.

## 3. Color key

Add a list below the color bar. Each line has the color, the account type and its percentage of all account balances.

- Combine groups that share a color, such as Roth 401(k) and Roth IRA, or the same account type for both people. Combine them in the bar too, so the bar and key match.
- Use `PORTFOLIO_KEYS`, `accountLabel` and `accountColor` from `src/ui/accountPalette.js`. Each group already has a `series`.
- Leave out types with no money. Show “Less than 0.1%” for a very small share.
- The bar stays hidden from screen readers. The key is a real list with a label.
- Hide the bar and key when there are no balances, as the bar does now.

The percentage inside an open group is a share of that section, such as Shared accounts. Leave it as it is.

## 4. Help text and arrow

- Replace the instruction with “Open a group to see each account, or choose Edit balance to change its total.”
- Move “Home equity, mortgages and other loans are separate” and its link below the account sections.
- For a couple, move the note about shared and separate accounts there too.
- Replace the `›` and `⌄` characters with the green arrow used by the section rows in `src/styles/sections.css`. Center it on the row. It points right when closed and down when open. Keep the `.accounts-toggle` class and `aria-expanded`, which search and page links use.

## 5. Cents

`$981.4` should read `$981.40`. Whole amounts stay without cents, such as `$900,000`.

In `AccountManager.jsx`, replace the two fraction options in `Intl.NumberFormat` with `trailingZeroDisplay:'stripIfInteger'`. The same format appears in `src/App.jsx` (the estate section of the report) and `src/ui/RetirementBudget.jsx` (monthly amounts). Fix those too, with one shared formatter if that is simpler. A browser that doesn't support the option shows `$900,000.00`, which is still correct.

## 6. Update the guide

In `design/STYLE_GUIDE.md`, under **Compact laptop layout**, add that Review balances shows its totals and color key in a column at the right, with the accounts starting beside them. In **Account entry**, mention the key. No colors change, so `design/palette.html` needs no edit.

## Checks

1. Run `npm test`, `npm run lint` and `npm run build`. Note any failures that existed before you started.
2. Add a small test for the money format: a whole amount, one ending in a zero cent such as 981.4, zero, and a negative amount.
3. Look at the page with the sample plan, an empty plan, a couple plan, a plan with several named accounts, one with an inherited account, and one whose listed accounts don't match the total. Use 1789 × 909, 1536 × 780, 1280 × 720, 1440 × 1100, 1024 × 768 and 375 × 812.
4. Try the page with the menu collapsed, and with unsaved changes. Unsaved changes can wrap the header to two rows, and the summary must stay below it.
5. Open and close groups, and use Expand all. The keyboard focus must stay on the button.
6. Use Edit balance and Edit for a named account. Each must open the right field, and Back must return here.
7. Use search and “On this page” to reach Account balances, one account type, and Inheritances and tax settings.
8. Check extra large text, roomier controls, strong contrast, 200% zoom and visible keyboard focus. Seven-figure amounts with cents must not overlap or be cut off in the summary.
9. `tests/account-entry.browser.cjs` and `tests/edit-summaries.browser.cjs` cover this page and need Playwright, which isn't installed in this project. If it isn't available, say so and don't add it.

Finish with screenshots at 1789 × 909 and 375 × 812 using the sample plan, a list of changed files, and anything you couldn't check.

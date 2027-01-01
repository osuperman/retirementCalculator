# Yearly update and first answer

Checked on January 1, 2027. These entries cover two new ways to fill in a plan. **Update your plan** moves an existing plan to the current year. **Your money, roughly** starts a new plan from a few amounts. Both write to fields the planner already had and run the existing projection. Neither adds a projection rule.

## YU01 · Moving a plan to a new first year

- **Shown as:** the ages in “Update your plan for 2027” and the list headed “Also moved to 2027”.
- **Formula:** with *n* = new first year − old first year, add *n* to the first year and to each current age. Keep the retirement, benefit and last ages. Entries tied to an age or a calendar year therefore stay on the same dates. These count from the first year, so they change too:
  - Home mortgage, existing loans and existing properties: the balance after 12 × *n* payments on the same schedule, with 12 × *n* fewer payments left.
  - Value of an existing second property, and the home value on the estate page when a growth rate is entered: value × (1 + growth) ^ *n*.
  - Cash or a sale from an inheritance dated before the new first year: switched off, because the money is in the new balances.
- **Inputs and units:** ages and years are whole numbers. Balances are US dollars rounded to the cent. Mortgage and loan rates are yearly decimals divided by 12. Spending, pay and benefits keep their amounts and now count as the new year’s dollars, which the window says.
- **Loans with unusual terms:** compare every later payment before and after the move. When any differs by $1 or more, keep the loan as entered with its original first year. When that isn’t possible, name the loan and ask the person to check it.
- **Required withdrawals:** the birth year doesn’t change, so an earlier check of the starting age holds. Entering a different age clears it.
- **Code:** `moveToYear` in [yearUpdate](../../src/ui/yearUpdate.js), using `mortgageYear` and `loanTimeline`.
- **Worked example, mortgage:** $200,000 at 6% over 360 months costs 200,000 × 0.005 ÷ (1 − 1.005^−360) = $1,199.10 a month. After 12 payments, 200,000 × 1.005^12 − 1,199.10 × (1.005^12 − 1) ÷ 0.005 leaves $197,543.98 and 348 payments.
- **Worked example, loan:** $12,000 at 0% over 24 months is $500 a month and leaves $6,000 and 12 payments. An extra $100 a month leaves $4,800. An extra $500 a month pays it off.
- **Worked example, property:** $300,000 growing 4% becomes $312,000. $120,000 owed over 120 months at 0% becomes $108,000 and 108 payments.
- **Threshold:** a mortgage with 10 payments left is paid off in the first year.
- **No effect:** moving to the same year changes nothing. A loan or property that starts on a known date keeps every entry. A plan that already starts this year shows an explanation instead of the form.
- **Whole-plan check:** with no inflation, a plan that restarts from its own projected balances repeats the remaining years within $30 or 0.05%, whichever is larger. The balances are rounded to the cent and the tax basis to a share, which explains the allowance.
- **Tolerance:** one cent on balances and exact on dates, ages and counts.
- **Test ID:** YU01 in `tests/year-update.test.mjs`.

## YU02 · Entered balances against the plan

- **Shown as:** “Your plan expected $635,000 by January 2027. You have $5,000 more.”
- **Formula:** expected = the projected portfolio at the end of the year before the new first year. Difference = total of the entered balances − expected. Both totals subtract credit card debt.
- **Inputs and units:** the projected closing portfolio in that year’s dollars, and the entered balances checked by the same rules as [BR01](balance-review.md).
- **Assumptions:** December 31 and January 1 are treated as the same moment. The difference can come from markets, spending or saving. The window gives the amount and no cause.
- **Code:** `expectedBalance` in [yearUpdate](../../src/ui/yearUpdate.js), shown by [YearUpdate](../../src/ui/YearUpdate.jsx).
- **Worked example:** $100,000 in cash at 0% and $10,000 on a card at 0% with no payment gives $90,000 expected. Entering $104,000 and $8,000 gives $96,000, or $6,000 more.
- **No effect:** a difference under $1 reads “You have the same.” A plan with no balances shows no comparison.
- **Tolerance:** exact to the dollar.
- **Test ID:** YU02, “the expected balance and the entered balances both subtract card debt” in `tests/year-update.test.mjs`.

## YU03 · Before and after

- **Shown as:** the small table with “Money lasts” and “Left in” the plan’s last year.
- **Formula:** run the existing projection for the open plan and for the moved plan with the entered balances. Show the first year with a shortfall, or the last year of the plan, and each closing portfolio in the last year of the moved plan.
- **Inputs and units:** closing portfolios in future dollars. Each plan counts inflation from its own first year, and the table heading says “Future dollars”.
- **Assumptions:** no result appears until every age and balance is valid and the plan has retirement spending.
- **Code:** `previewUpdate` in [yearUpdate](../../src/ui/yearUpdate.js) and `projectionFigures` in [trackingModel](../../src/ui/trackingModel.js).
- **Worked example:** entering $25,000, $210,000, $330,000 and $55,000 starts the preview in 2027 at $620,000. The open plan keeps its own first year and balances.
- **Threshold:** a plan that ends at the current age has no later year, so the window explains that and can’t be applied.
- **Tolerance:** exact to the dollar.
- **Test ID:** YU03, “the preview uses the entered balances and never edits the open plan” in `tests/year-update.test.mjs`. `tests/yearly-update.browser.cjs` covers Cancel, Update my plan, saving and Save a copy.

## QS01 · The first answer from a few amounts

- **Shown as:** “See my first answer” on the start page, which opens Summary.
- **Rule:** place each amount in an existing field. Savings and investments go to the 401(k) balance, pay to salary, Social Security to the yearly benefit and spending to everyday retirement spending. Yearly saving fills this year’s employee 401(k) limit for the person’s age. Anything above it goes to the brokerage account.
- **Formula:** 401(k) contribution = min(yearly saving, limit). Brokerage contribution = yearly saving − 401(k) contribution.
- **Inputs and units:** US dollars a year in today’s prices. The limits come from `getContributionLimits`, covered in [Tax, benefits and limits](tax.md).
- **Assumptions:** all savings are treated as pre-tax, so withdrawals are taxed in full. Everything else keeps the defaults for a new plan. Summary calls the result rough and lists what to add next. Spending covers health and housing until the person enters those costs separately.
- **Pay:** the projection counts yearly saving only when pay is entered, so the page asks for both and rejects saving above pay. Someone past their retirement age needs neither.
- **Code:** `roughPlan` in [startPlan](../../src/ui/startPlan.js).
- **Worked example:** $300,000 at the default 6% growth and $15,000 saved at the end of the year give $333,000. With no saving, expect $318,000.
- **Threshold:** saving exactly the limit puts $0 in the brokerage account. One dollar more puts $1 there. At 52 the catch-up amount raises the limit, so the same saving stays in the 401(k).
- **No effect:** “Continue to Basics” uses the ages alone and leaves every amount at zero.
- **Tolerance:** exact to the dollar.
- **Test ID:** QS01 in `tests/quick-start.test.mjs`. `tests/first-answer.browser.cjs` covers blanks, mistakes, a couple and saving.

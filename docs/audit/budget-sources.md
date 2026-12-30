# Spending inputs and displayed amounts

Reviewed December 30, 2026 against the approved [planner UI guide](../../design/STYLE_GUIDE.md), the planner’s December 30 [budget comparison conventions](register.md) and the user’s examples. These are display, timing and editing rules. They introduce no external rates, market data or tax rules. The examples below use fictional dollars, effective for the displayed projection year. The [independent tests](../../tests/budget-sources.test.mjs) and [browser workflow](../../tests/budget-sources.browser.cjs) cover the intended behavior.

## BS01 · Current and draft

In [budgetDraft.js](../../src/ui/budgetDraft.js) and [RetirementBudget.jsx](../../src/ui/RetirementBudget.jsx) the current amount is present when a category schedule is enabled, the annual amount is positive, or the user explicitly confirmed zero. A blank single amount stored as zero stays unanswered. At the first retirement age (current age if already retired), the full-year monthly difference is (draft annual cost − current annual cost) / 12, rounded to cents. With $250 essential and $150 extra each month, the desired draft totals $4,800 annually. Against confirmed $0 the difference is $400 monthly. Against $4,800 the difference is zero. Require an exact presence flag and exact displayed cents. The original confirmed-zero preview failed the presence check.

## BS02 · Search destinations

[Search catalog](../../src/ui/searchCatalog.js) and [ranking](../../src/ui/predictiveSearch.js) map the exact terms to an editor, a view or an explanation. The exact destination and action must match. For example, “Tested budget” opens an explanation and leaves the active budget unchanged. “Desired” targets category inputs. The former label initially had no match. There is no numerical approximation.

## BS03 · Current level, extras and test

[spendingPreviews.js](../../src/ui/spendingPreviews.js) reuses the active dates, scaling and phase from [lifestyle.js](../../src/finance/lifestyle.js). In [SpendingPreviews.jsx](../../src/ui/SpendingPreviews.jsx) full-year extras in today’s prices are the desired annual amount minus the essential annual amount at the same age. For a $68,000 desired budget and $44,000 in essentials, extras are $24,000. The current monthly equivalent is $5,666.67, while a separately tested $100,000 is $8,333.33. The test leaves the current plan unchanged. A 50% phase first applies at the start age. At 60, a phase starting at 61 has no effect, one starting at 60 reduces the extras to $12,000 and a category starting at 61 contributes $0. Require exact displayed cents. The search amount is the annual target before category dates and phases.

## BS04 · Annual input

[BudgetSourceDialog.jsx](../../src/ui/BudgetSourceDialog.jsx) and [budgetDraft.js](../../src/ui/budgetDraft.js) use the entered annual amount for the individual or shared household. The full-year average is that amount / 12, in today’s dollars, displayed to cents. $54,000 gives $4,500 per month. Negative or missing amounts are rejected. $0 requires explicit confirmation, $0.01 clears that confirmation. The action leaves individual partner values and any dormant schedule intact. It cannot overwrite an enabled category schedule. Apply affects the open plan. Cancel leaves the original unchanged. Saving and reopening are verified separately. The working and survivor annual estimate inputs use the same existing annual units, with no change to the corresponding category sum.

## BS05 · After an edit

[budgetLinks.js](../../src/ui/budgetLinks.js) displays the selected month’s original and recalculated withdrawal need in that year’s dollars, using the existing [monthly schedule](../../src/finance/schedule.js). Need equals bills plus tax minus available income. Negative values denote a surplus. With no income, taxes or inflation, $12,000 per year means $1,000 each month. Adding $500 in February changes February to $1,500 and leaves January at $1,000. Compare amounts to displayed cents and label unchanged months accordingly. Cancel reports no change. The browser case increases a recurring $2,000 monthly category by $100 and expects $5,766.67 in January. See [monthly calendar](monthly-calendar.md) for the source attribution, precision and timing checks.

## BS06 · Category entry equivalents

Reviewed December 30, 2026 against the approved everyday spending example, the [category editor](../../src/ui/RetirementBudget.jsx) and the [budget validation and annual total rules](../../src/finance/lifestyle.js). These are unit conversions using twelve months per year. No external rates apply.

[budgetEquivalent](../../src/ui/budgetEntry.js) reads one essential or extra draft amount in unrounded monthly US dollars at today’s prices. When entering a yearly amount, the editor divides it by 12 and the hint displays that monthly value. When entering a monthly amount, the hint displays the monthly value × 12. The conversion describes a full year of that entry before age ranges, spending phases, partial years or inflation. Switching units or reading the hint leaves the underlying amount and projection formulas unchanged.

For example, $1,000 a year gives $83.33 a month on screen. Switching back still gives $1,000 a year. Entering exactly $83.33 a month gives $999.96 a year. Zero extras give $0 in either period. A positive amount below half a cent displays as “&lt;$0.01” to distinguish it from zero. An annual $0.05 falls below this monthly threshold and $0.06 reaches it, displaying $0.01 a month. Blank, nonnumeric, nonfinite and negative amounts have no equivalent. The monthly limit is $10,000,000,000 inclusive. [BS06 tests](../../tests/budget-entry.test.mjs) require exact displayed cents, units and missing states.

The field and the hint share `budgetEntryAmount`. Multiply the monthly amount by the display period (1 or 12) and by 100, add one machine epsilon times the absolute cent value to compensate for floating-point error, round to the nearest integer and divide by 100. The input retains negative entries for correction and leaves missing amounts blank. The original conversion displayed $0.03 a month for $0.42 a year because the computed value fell just below 3.5 cents. The monthly field and hint now both display $0.04. At $0.41 and $0.43 a year the expected monthly displays remain $0.03 and $0.04. The unrounded monthly values continue to drive the projection.

# Annual spending examples and links to plan entries

Reviewed December 30, 2026. The examples use the plan’s own annual budget at today’s prices. The person can change the preview, compare it under the same markets or save it as a separate plan. Entering a number leaves the working and saved budgets untouched.

## ES01 · Annual difference

Let B be the current annual everyday budget before spending phases and T the example’s annual budget. The existing grid uses the nearest dollar to 0.85 × B, B itself and the nearest dollar to 1.25 × B. The text uses the actual target after rounding. The dollar change is T − B to the nearest cent. The percentage is 100 × the absolute dollar change divided by B, shown to two decimal places at most. Words show the direction. A nonzero change smaller than 0.01% reads “<0.01%”. A confirmed $0 baseline has no percentage change. An unchanged amount says “Same annual budget”.

At $60,000 a year the examples are $51,000 and $75,000. The first is $9,000 less (15%). The second is $15,000 more (25%). A $57,250 example is $2,750 less, or 4.58% to two decimals. These percentages describe budget changes. They do not estimate investment returns or success rates.

## ES02 · Custom target

Enter T directly in annual dollars with up to two decimal places. A signed percentage p instead gives T = B × (100 + p) ÷ 100, rounded to cents. A 10% cut to $60,000 gives $54,000. Zero percent leaves $60,000 unchanged. From a confirmed zero use the dollar field. A blank, a nonpositive result or a target above $1 trillion cannot run. This is a preview input limit. The plan can still record a confirmed $0 through Spending.

Use the selected retirement age for the primary person and leave the spouse’s date alone. Keep other assumptions and the displayed dollar basis for portfolio values. The existing simulation uses each category’s applicable ages and spending phases. For couples with a positive original budget, it scales the separate survivor budget and its categories by T ÷ B. Healthcare and separately scheduled costs remain separate. A result expires when the inputs change.

## ES03 and ES04 · Source selection

Comparison rows carry a plan identifier, a field and an owner. A saved plan must load successfully before editing. A temporary market comparison has no editable saved source. In Projected taxes, restrict the schedule to the displayed period and the named person’s eligible years. Prefer the selected year with a positive projected conversion, then the first positive transfer, then the same choices for requested targets. Otherwise use the selected eligible year or first eligible year. If a person retires in 2028 and requests a conversion in 2029, a report ending in 2027 has no link for that person. A 2028–2029 report with no actual transfer opens their requested 2029 amount.

## Sources and controls

The sources are the planner’s [scenario grid](../../src/App.jsx), [budget rules](../../src/finance/lifestyle.js), [survivor scaling](../../src/finance/fundingStatus.js), [yearly conversion requests](../../src/ui/rothAmounts.js) and [eligibility dates](../../src/ui/rothAnalysis.js), reviewed December 30, 2026. These controls introduce no new statutory assumptions. See [target arithmetic](../../src/ui/scenarioComparison.js), [preview controls](../../src/ui/ScenarioComparison.jsx) and [source selection](../../src/ui/editSources.js).

Run [ES01–ES04](../../tests/edit-sources.test.mjs) and the [browser workflow](../../tests/edit-sources.browser.cjs). Require exact cents, exact labels after rounding, exact owners and years, and unchanged saved inputs after cancellation. The browser check also covers the missing Estate home value, forecast rates, keyboard focus, a couple’s return to the same year, plan-switch confirmation and preservation of an unapplied conversion while changing owners.

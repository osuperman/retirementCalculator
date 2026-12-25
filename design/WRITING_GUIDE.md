# How Retirement Planner talks to people

Use this guide alongside [Heritage](STYLE_GUIDE.md) when writing a page, field label, error, search answer or report. Picture someone at the kitchen table with a statement in one hand. What do they want to know? What can they do with the answer?

## Start with the person’s question

1. **Give the answer first.** “Your savings could run out at age 91.” State the assumption or comparison that makes the answer meaningful.
2. **Explain what it means.** “You’ve planned through age 95, so that leaves 4 more years of expenses to cover.”
3. **Offer a useful next step.** “See what happens in 2072” takes the reader to the year the gap appears. Put the full calculation in **Explain my numbers** or the relevant detail view.

Use **you** and **your** for the person and their plan. Use **we** for a specific calculation the planner performs. Keep sentences short. Read them aloud. Use contractions when they sound natural. Avoid exaggerated reassurance, scolding, slogans and sales language. Especially around illness, loss or running short, state the facts with care and give the reader a choice.

## Words to use

| Situation | Example | Why it works |
| --- | --- | --- |
| New visitor | “How much do you expect to spend each month?” | Asks about a familiar decision and gives a unit. |
| Missing detail | “Your plan has no retirement expenses yet. Add your expected spending to see how long your savings could last.” | Explains why the missing amount matters. |
| Invalid entry | “Enter the age you plan to start Social Security, from 62 to 70.” | Gives the supported range for this field. Use the actual validation limits. |
| Partial result | “We couldn’t finish 3 of the tests. The range shows how much those missing results could change the answer.” | Gives an honest reason for uncertainty. |
| Money still in the plan | “You could have a shortfall at age 83. You’d still have some savings, but you couldn’t use enough of them to cover that year’s bills.” | Distinguishes an unpaid bill from an empty account. |
| Proposed change | “This is a preview. To keep it, apply your changes or save a copy before you leave.” | Makes clear when an action affects the current plan. |
| Unavailable comparison | “These plans cover different years. Choose a snapshot that overlaps this one to compare balances.” | Names the obstacle and how to fix it. |
| Sensitive decision | “Could one of you cover the bills on your own?” | Gives a couple a practical reason to look at survivor planning. |
| Storage failure | “Your browser is out of space. We couldn’t save these changes.” | Says what happened. Offer a safe recovery action if one is available. |

## Be precise about money

- Say **could**, **estimate**, **projected** or **under these assumptions** when talking about the future. Reserve definite language for what the user entered, what the model tested and what has actually been saved.
- Say whether a number is monthly, annual, a balance at a point in time or a total for the full plan. Name the year or age, the person in a couple, and whether the figure uses **today’s dollars** or **future dollars**.
- If a plan covers expenses to the chosen final age, stop there. A last modeled year tells us nothing about the following year. If there is no spending estimate, explain what’s missing before drawing a conclusion.
- Distinguish **a bill**, **a payment source** and **a transfer**. For example, a Roth conversion moves savings between accounts. The tax it may create can affect available cash.
- Give comparison results a clear reference. Say “$200 more each month than your current plan.” A ranking reflects the goal, limits and options tested. Mention the trade-off and let the reader decide.
- Explain simulated results as counts or shares of completed tests, with the actual denominator used. If a range includes unfinished tests, explain the endpoints. Identify any automatic spending cuts and keep a single setback separate from a probability.
- Explain an unfamiliar term where it first matters, then offer the glossary or a short example. Keep exact names in financial reports. Avoid unexplained abbreviations on buttons and status messages.

## Make the next action clear

- Use **current plan** in prose for the plan being edited. **Saved plan** means a stored version. **Preview** is temporary. **Save a copy** keeps an alternative separate. If a control is named differently, quote its actual label.
- Label actions with a verb and an object. Prefer **Review income**, **Compare Roth options** and **See 2035** over generic “Go” or “Inspect.” Keep navigation names consistent with Search and **Back to…**.
- Distinguish a regular plan export, a shareable report and a full backup. Say which contains private information. Avoid promising recovery until the file or save has been verified.
- For a destructive action, name what will change and what stays intact. For an error, explain what happened, what was saved and the next safe step. Do not repeat the same warning in several places on one screen.
- Use complete, useful sentences for screen-reader labels. Never convey a result by color alone. Make the essential message fit at large text sizes and on a phone. Keep technical details available below it.

## Review before release

Read a new plan, a fully funded plan, a tight budget, a shortfall with savings left, a depleted plan and a couple’s plan. Check zero, one, many and missing values. Verify that years, ages, account names, totals and comparison direction agree with the calculation each time. Test links and keyboard flow. Keep explanation text local, using reviewed sentences and existing results. No additional AI service is needed.

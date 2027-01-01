# How Retirement Planner talks to people

Use this guide alongside the [project style guide](STYLE_GUIDE.md) when writing a page, field label, error, search answer or report. Picture someone at the kitchen table with a statement in one hand. What do they want to know? What can they do with the answer?

## Start with the person’s question

1. **Give the answer first.** “Your portfolio could run out at age 91.” State the assumption or comparison that makes the answer meaningful.
2. **Explain what it means.** “You’ve planned through age 95, so that leaves 4 more years of expenses to cover.”
3. **Offer a useful next step.** “See what happens in 2072” takes the reader to the year the gap appears. Put the full calculation in **Explain my numbers** or the relevant detail view.

Use **you** and **your** for the person and their plan. Use **we** for a specific calculation the planner performs. Keep sentences short. Read them aloud. Use contractions when they sound natural. Avoid exaggerated reassurance, scolding, slogans and sales language. Especially around illness, loss or running short, state the facts with care and give the reader a choice.

## Make the result explicit

- Name the account, person, setting or calculation in the explanation. A reader should understand a sentence even when the heading has scrolled out of view. Write “Cash is the first available account in your withdrawal order.” Keep account labels and owner names consistent with the figures.
- Give a calculated result a descriptive heading such as **Projected withdrawals by account**. Say what the planner has already calculated. Use “choose”, “decide” or “review” when the reader actually has a choice or a task. Keep optional changes separate from the result.
- Show what a figure measures and when. Explain how much the plan would withdraw, what the withdrawal covers and how much would remain available before growth. Reserve **gap**, **shortfall** and **still needed** for projected costs left uncovered after income and all permitted withdrawals.

## Words to use

| Situation | Example | Why it works |
| --- | --- | --- |
| New visitor | “How much do you expect to spend each month?” | Asks about a familiar decision and gives a unit. |
| Missing detail | “Your plan has no retirement expenses yet. Add your expected spending to see how long your portfolio could last.” | Explains why the missing amount matters. |
| Spending outside retirement | “Groceries start at age 96. Your plan ends at age 95.” | Check which costs apply during retirement before describing bills as covered in Help or a market test. |
| Unavailable withdrawal rate | “A withdrawal rate needs a positive portfolio value at the start of retirement.” | Reserve 0% for plans with a positive opening balance and no withdrawals. |
| Blank field | “Not entered” | Use when the form shows a blank. Show a recorded zero as “$0 a year” or the matching amount and unit. Older fields that store a blank and a zero identically follow the form’s display. |
| Empty list | “None added” | Use when a list has no entries, such as loans or additional properties. Distinguish excluded entries from an empty list. |
| Section review | “No tax-free HSA payments” with “Review HSA payments” | Name the issue even when the section is closed. When open, explain the effect and link to the field. When the item may not apply, name the box that turns it off, such as “Pay some healthcare costs from an HSA”. Clearing it removes the item and keeps any amounts. When the assumption may be right, name the box that confirms it. Write that label as a statement the person can check, such as “My pay is about the same every month”. Use “Must fix” when an item blocks the calculation. A blank field alone does not create a review item. |
| Invalid entry | “Enter the age you plan to start Social Security, from 62 to 70.” | Gives the supported range for this field. Use the actual validation limits. |
| Partial result | “We couldn’t finish 3 of the tests. The range shows how much those missing results could change the answer.” | Gives an honest reason for uncertainty. |
| Money still in the plan | “You’d need about $2,000 more to cover expenses in 2035 (age 76). You’d still have money in your accounts, but you couldn’t use enough of it that year.” | Explains how a shortfall can occur while account balances remain positive. |
| Projected expenses | “Amount still needed” in a column, or “You’d need $2,000 more to cover expenses in 2035 (age 76).” | Name the period and amount when available. A projected gap does not mean someone missed a payment. |
| A year with every bill paid | “You’re covered this year. You’d need $60,000, and your plan uses $60,000 from your cash and savings accounts.” | Answers the question before the amounts and names the account. Leave out “covered” when the budget is missing or any amount is unpaid. |
| Dates | “2042, age 66” or “2051, ages 75 / 73” beside a chart. Use “in 2042 (age 66)” in a sentence. | Readers should never need to calculate their ages. Use each plan’s calendar. |
| Proposed change | “This is a preview. To keep it, apply your changes or save a copy before you leave.” | Makes clear when an action affects the current plan. |
| Unavailable comparison | “These plans cover different years. Choose a snapshot that overlaps this one to compare balances.” | Names the obstacle and how to fix it. |
| Sensitive decision | “Could one of you cover the bills on your own?” | Gives a couple a practical reason to look at survivor planning. |
| Storage failure | “Your browser is out of space. We couldn’t save these changes.” | Says what happened. Offer a safe recovery action if one is available. |

## Financial vocabulary

Use the same name for a figure in navigation, forms, search results, chart keys, tooltips, tables, explanations, reports and exports. Choose the name from the underlying calculation. Keep older search phrases as aliases. Preserve user-entered names and the internal keys used by saved plans.

| What the figure measures | Wording to use |
| --- | --- |
| Cash and investments across the plan, less remaining credit card debt | **Portfolio value**. Use **starting portfolio value**, **year-end portfolio value** or **ending portfolio value** to identify the date. Home equity and separate loans are outside this figure. |
| Bank balances and cash | **Cash** or **cash and savings accounts**. Keep the actual names **savings account**, **high-yield savings account** and **health savings account (HSA)**. Reserve **cash reserve** for money the user has chosen to set aside. |
| Invested assets | **Investments**. Use **brokerage account** for investments held outside retirement accounts. Label money raised by selling those investments **brokerage account sales**. Explain that “taxable” refers to possible taxes on earnings or profits. Keep the sale amount, profit and estimated tax separate. |
| New deposits for retirement or investing | **Contributions**. Identify the account, period, employer match and any additional contributions. A Roth conversion is a transfer. |
| Money drawn from accounts during a period | **Account withdrawals**. Distinguish projected withdrawals from the amount needed after income, and show transfers separately. |
| A projection that applies an assumed tax rate to remaining deferred balances | **Estimated after-tax portfolio value**. Name the assumption. The regular portfolio figure includes money that could be taxed later. |
| A reduction in costs | **Estimated tax reduction** for tax comparisons, **Marketplace premium assistance** for help paying premiums. |
| Assets including property, less liabilities | **Net worth**. Use only for a measure that includes those assets and debts. |
| Money kept from selling the main home | **Home sale deposit**. Show the cash added to the portfolio in January, separately from income and withdrawals. The year-end balance also reflects spending, transfers and returns. |

Avoid “savings” by itself. A person looking for a bank account, a paycheck deduction or a tax reduction should be able to tell which one a number describes. A balance is measured at one point in time. Contributions and withdrawals cover a period. Keep them in separate groups even when they appear beside the same chart.

## Be precise about money

- Direct people to **Edit my plan → Enter healthcare costs** for yearly costs and Medicare start dates. Use **Healthcare before and after Medicare starts** for the form and **Tax & healthcare projections → Projected healthcare costs** for the results. Ask for a full year of premiums and out-of-pocket costs in today’s dollars for each period that applies. Keep the start month and each person’s name visible.
- Describe money from the household’s point of view. A withdrawal uses savings, and a Roth conversion moves money between accounts. Show any resulting tax separately. Name the source or cost in words even when the amount has a color.

- Say **could**, **estimate**, **projected** or **under these assumptions** when talking about the future. Reserve definite language for what the user entered, what the model tested and what has actually been saved.
- Say whether a number is monthly, annual, a balance at a point in time or a total for the full plan. Name the year or age, the person in a couple, and whether the figure uses **today’s dollars** or **future dollars**.
- If a plan covers expenses to the chosen final age, stop there. A last modeled year tells us nothing about the following year. If there is no spending estimate, explain what’s missing before drawing a conclusion.
- Distinguish **a bill**, **a payment source** and **a transfer**. For example, a Roth conversion moves money between accounts. The tax it may create can affect available cash.
- For Roth comparisons, name the baseline, year and direction. Use “Income tax rises by $1,200 compared with your current plan.” Identify a single source only when it covers the full difference. If several withdrawals shift, show the amounts by account and any expenses still unpaid. Make clear that editing a projection does not move money.
- Say **At reserve** when all remaining cash is set aside. Show the balance, the target and the first year this happens. Explain how inflation affects the target and how much of any new withdrawal replaces a reduction elsewhere. Use an inherited contract’s name and type when the withdrawal belongs to that account. Once a payment goes into cash or brokerage, identify the account used for spending.
- Give comparison results a clear reference. Say “$200 more each month than your current plan.” A ranking reflects the goal, limits and options tested. Mention the trade-off and let the reader decide.
- Explain simulated results as counts or shares of completed tests, with the actual denominator used. If a range includes unfinished tests, explain the endpoints. Identify any automatic spending cuts and keep a single setback separate from a probability.
- Explain an unfamiliar term where it first matters, then offer the glossary or a short example. In a help icon, use one to three short sentences. Only a term with a penalty attached may run longer. Say what it is, then why it matters or where to find the number, such as the form or statement that shows it. Keep exact names in financial reports. Avoid unexplained abbreviations on buttons and status messages.

## Make the next action clear

- Call the applied amount **Everyday budget in your plan**. Use **Essentials only** and **Essentials and extras** for the two levels. If extras are $0, explain why the levels match for that year. Call an unapplied edit a **Draft**. Keep a spending test under **Test a different budget**, label the result **Preview only** and state the amount the plan still uses.

- For **Things to check**, preview the topics and use one count. Give each numbered item a specific subject, describe the assumption or missing detail, and say what the person can do. Use **Must fix** for blocked calculations, **Optional** when the current assumption may be right, and **For information** when no entry is required. Name the destination on each link, such as **Enter first Roth IRA year**.

- Name the purpose of a field when you label it. Under **First year of your projection**, ask for the **Year for your starting account balances**. Explain how the January 1 balances and ages set the starting point for income and spending projections. Explain separately where to enter retirement ages.
- Call the example **Retire at 60** and identify it as a sample. Preserve the names people choose for saved copies.

- Use the [menu names](../src/ui/navigation.js) and [account section names](../src/ui/accountSections.js) for destinations. Pair each account section title with one sentence naming what the reader can change. Keep that sentence visible in Guided and Compact views when the section is closed.
- **Cash and savings accounts** records the full balance. **Cash reserve** is the part set aside. Use **Cash reserve and withdrawal order** for the section and **Withdrawal order** for the choice. Explain that **Use cash first** disables the reserve. Keep the old terms searchable.
- Match the [field labels](../src/finance/fieldLabels.js) across entry forms, Quick edits, plan comparisons and exports. Keep **Roth conversion settings** for the form, **Roth conversions** for the page and **Edit yearly amounts** for the editor.

- Use **current plan** in prose for the plan being edited. **Saved plan** means a stored version. **Preview** is temporary. **Save a copy** keeps an alternative separate. If a control is named differently, quote its actual label.
- Label actions with a verb and an object. Write **Open** and the page’s own name for a page, **Edit** and the entry’s name for an entry, and **See 2035** for a year. Keep **Review** for warnings and items to check. Avoid generic “Go” or “Inspect.” Keep navigation names consistent with Search and **Back to…**.
- Use **Edit** beside the name of an editable entry and **Close** when its fields are visible. **Done** closes a long editor. Reserve **Save changes** for saving the plan. When an action appears outside its row, name the object, as in **Edit inheritance**.
- In Guided view, explain each page or section link with a short question in the reader’s voice. Match its title to the destination in both Guided and Compact views. For example, **Account activity** asks “Which accounts will I draw from?”
- Say **Update my plan for 2027** for the yearly window and **Yearly update** when none is due. Call the start page’s result a **first answer** and describe it as rough. Say **Mark Basics as reviewed** for the link under a setup page.
- Distinguish edits, projections and tests. **Quick edits** changes the open plan. Say when a preview takes effect. Use **Market crash & other setbacks** for a specific event, **Simulate different markets** for many possible outcomes and **Compare forecasts** for assumptions about rates and inflation. Keep previous names as search aliases.
- Use **Plan actions** for files and saved plan commands. Distinguish exporting one plan, backing up everything and printing a report. Keep **Ask AI about this plan** separate from built-in explanations. Explain what would be shared before sending anything.
- Distinguish a regular plan export, a shareable report and a full backup. Say which contains private information. Avoid promising recovery until the file or save has been verified.
- For a destructive action, name what will change and what stays intact. For an error, explain what happened, what was saved and the next safe step. Do not repeat the same warning in several places on one screen.
- Use complete, useful sentences for screen-reader labels. Never convey a result by color alone. Make the essential message fit at large text sizes and on a phone. Keep technical details available below it.

## Review before release

Read a new plan, a fully funded plan, a tight budget, a shortfall with money left in accounts, a depleted plan and a couple’s plan. Check zero, one, many and missing values. Verify that years, ages, account names, totals and comparison direction agree with the calculation each time. Test links and keyboard flow. Keep explanation text local, using reviewed sentences and existing results. No additional AI service is needed.

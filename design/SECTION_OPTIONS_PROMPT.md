# Prompt: better options for pages with many sections

Copy everything below the line into a new coding session opened in this repository.

---

Evaluate whether expandable sections are the best way to organize the long pages in Retirement Planner. Show me better options as mockups I can click through. This is a design review only. Don't change anything in `src`, `tests` or the style guide. I'll choose a direction before anything is built.

## Why I'm asking

An accurate projection needs a lot of detail, so some pages are long lists of closed sections. **Spending** is the clearest example. Seeing every section at once is overwhelming, and so is opening them one by one.

Two things already work well:

- **The category on the left and its current value on the right.** I love this. Keep it in every option.
- **Tabs.** They made the rest of the site much easier to use, which is what raised this question.

Don't assume tabs are the answer. Tabs hide content too, and could hide values I can now see at a glance. Tell me plainly where they would help and where they would make things worse. If the current design is the best choice for some pages, say so.

## Read first

- `AGENTS.md`, `design/STYLE_GUIDE.md` and `design/WRITING_GUIDE.md`
- `design/SECTION_ROWS_PROMPT.md`, which explains how the current rows were designed
- `src/ui/SectionRow.jsx`, `src/ui/sectionSummaries.js`, `src/ui/EditSummary.jsx` and `src/ui/PageTabs.jsx`
- `SETTINGS_PAGES` in `src/ui/navigation.js`, for the six **Edit my plan** pages

## 1. List what we have

Find every expandable section in the running app. For each, record the page, its purpose, how many fields or figures it holds and whether its closed row shows a value. Sort them by purpose:

- Entering or changing plan details
- Explaining a result
- Showing a table, chart or extra detail

Note where the same purpose gets a different design, and where sections sit inside other sections.

## 2. Find the principles that apply

Check current published guidance on accordions, tabs, summary lists, task lists, list-and-detail layouts and long forms. Use established sources such as the GOV.UK Design System and Nielsen Norman Group. Link to each page you rely on and give its point in one sentence. Say when a source argues against an option. Limit this to the five or six principles that affect the decision.

## 3. Design the options

Compare today's design with three options that differ in how they work, not just how they look. Consider these, and replace any of them if you find something better:

- **Tabs for groups.** Each group on a page becomes a tab, with its rows and values inside.
- **List and detail.** The rows and values stay in view on the left, and the chosen section opens beside them. On a phone it opens as its own screen.
- **What matters first.** Entered sections and anything to check come first. Sections that are “Not entered” or “None added” move into one short “Add to your plan” list.
- **Open when short.** Sections with a few fields are always open. Only long ones close.

For each option, explain how it works with the left menu, the page header's own row of tabs and Quick edits. Avoid two rows of tabs on one page.

## 4. Test them with real tasks

Use the same fictional plans for every option, one single person and one couple, with round example amounts. Walk through these tasks in today's app and in each mockup:

1. See what is missing on Spending.
2. Change a mortgage payment.
3. Add a one-time cost in a future year.
4. Change one partner's Social Security age.
5. Follow a **Must fix** item to its field, correct it and return.
6. Check everyday costs against healthcare costs.

Record the clicks, how many screens of scrolling it takes, and whether the other sections' values stay in view. Count these from the page and don't estimate them. Check 1536 × 780, 1430 × 732 and a 375 × 812 phone, and try each option using only the keyboard.

Every option must keep these working, so explain how each one would:

- Search, **On this page** and **Things to check** open the exact field.
- Back returns to the same place, with entries kept.
- A problem in a hidden section is visible without opening it.
- Printing shows everything.
- Text can be enlarged, and screen readers announce each section and its value.

## 5. Give me one page to review

Save one standalone file, `design/section-options.html`, in the main project folder so I can open it directly. Use the Mile Markers colors and type. Put these in order:

1. Your recommendation in two or three sentences, including its biggest drawback.
2. A clickable mockup of Spending for today's design and each option, at laptop and phone widths.
3. The task results in one table.
4. **One rule for the whole site:** when to use tabs, a row with its value, an always-open section or a separate screen. Write it so that two people would make the same choice, then apply it to every section from step 1.
5. The recommended design on two more pages, **Income** for a couple and the closed sections on **Summary**, to show that the rule holds.
6. What building it would involve: the pages affected, the tests that would change, the risks and which page to do first.

Keep the explanations short. Show the difference in the mockups wherever you can.

## Limits

- Create only the review page and any images it needs. Put temporary files in the scratch folder.
- Add no dependencies, AI features or new plan entries. Calculations and saved plans stay as they are.
- This repository is public. Never open, change, copy or take screenshots of my saved plan. Use a separate browser session with fictional plans.
- Don't commit or push.

## Done when

I can open the page, try each option and choose one. Check the page yourself at all three sizes first. Then give me the recommendation, its main drawback and anything you couldn't test. Ask which option I want, and stop there.

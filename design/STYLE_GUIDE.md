# Retirement Planner style guide

**Selected design · Sage** follows the approved Summary page. Use the pale green canvas (`#F1F4F0`), white header and panels, forest green (`#123C34`) for the active page, funded outlook and closing actions, and lime (`#CDE97A`) to emphasize the primary next step. [Shared colors](../src/styles/tokens.css) define the current values.

A first-time visitor should see where to enter plan details. A returning visitor should see how long the plan covers expenses, which assumptions produced the answer and what they can do next.

## Try a change

1. Open [palette.html](palette.html) from a local checkout in a browser. It works offline. Choose **Reset to Sage** to restore the current shared colors.
2. Pick a swatch. Review the example controls, status messages and contrast readings. Switch to grayscale and verify that labels still explain every result.
3. Use **Download colors** to keep a proposal. The preview never writes to the app. Reloading clears unsaved experiments.
4. When a direction is approved, edit the corresponding shared variables, check all affected states and update this guide in the same change. Review the examples again after reloading. The preview illustrates color roles and does not reproduce every component.

## Where to edit

Use the [writing guide](WRITING_GUIDE.md) for the words people read, including labels, errors and printed results.

| Change | Start here | Check alongside it |
| --- | --- | --- |
| Brand, backgrounds, text, account colors, states | [Shared colors](../src/styles/tokens.css) | [Base styles and focus](../src/styles/base.css) and [CSS import order](../src/index.css) |
| Header, navigation, return path | [Layout](../src/styles/layout.css), [navigation](../src/ui/PlannerNavigation.css) | [App shell](../src/App.jsx), mobile, long plan names, browser Back |
| Setup and forms | [Plan setup](../src/ui/PlanSetup.css), [settings](../src/styles/settings.css) | New, saved, imported and sample plans |
| Summary and metrics | [Dashboard](../src/styles/dashboard.css), [outlook styles](../src/ui/RetirementOutlook.css) | [Chart and labels](../src/ui/RetirementOutlook.jsx), shortfall, incomplete data |
| Annual rows and reports | [Year views](../src/styles/year.css), [Full detail](../src/ui/FullYearTable.css), [print styles](../src/styles/print.css) | Year selection, sticky headings, print and grayscale |
| Findability and guidance | [Search catalog](../src/ui/searchCatalog.js), [page guides](../src/ui/pageGuides.js), [help styles](../src/ui/PageHelp.css) | Guided and Compact views, glossary, search synonyms and return links |
| Questions and next steps | [Retirement questions](../src/ui/retirementQuestions.js), [tool layouts](../src/ui/PlannerTools.css) | Keep questions, searches and destinations consistent |
| Reading preferences | [Controls](../src/ui/ReadingPreferences.jsx), [reading styles](../src/styles/reading.css) | Keep Sage as the default. Check larger type, strong contrast and roomier controls together at phone and desktop widths |

## Color by purpose

Use the existing CSS variable for the role. An interactive link and a plotted line can look similar today and need to change independently later.

| Purpose | Shared variables | Rule |
| --- | --- | --- |
| Frame and surfaces | `--brand-header`, `--brand-header-control`, `--canvas`, `--surface`, `--line` | Use quiet backgrounds around dense figures. Separate sections with space and fine rules. |
| Text | `--ink`, `--ink-secondary`, `--ink-tertiary`, `--ink-muted` | Reserve the strongest weight for the main result. Keep units and dates legible. |
| Action and selection | `--primary`, `--interactive`, `--brand-tint`, `--focus`, `--focus-inverse` | Give the next task the strongest button. Pair selection with a mark, weight or border. Keep keyboard focus distinct. |
| Outcome | `--positive`, `--positive-ink`, `--warning-ink`, `--negative` and matching backgrounds | Use explicit labels such as “On track”, “Review expenses” and “Shortfall at age 84”. Pair with an icon or marker. |
| Money amounts | `--money-in`, `--money-out`, `--money-transfer`, `--money-transfer-inverse`, `--money-gap` | Use [moneyRoles.js](../src/ui/moneyRoles.js) on the labeled amount before formatting. Leave balances, mixed totals, differences, rates, fields and rounded zeros in their usual ink. |
| Account type | `--account-cash`, `--account-taxable`, `--account-inherited`, `--account-employer`, `--account-ira`, `--account-roth`, `--account-hsa` | Keep the same meaning across pages. Label each category. An account color carries no judgment about performance. |

**Charts.** Use `--chart-savings` for the Summary curve, `--chart-milestone` for retirement dates, `--chart-comparison` for comparison lines and `--chart-range` for the market band. Preserve account-specific hues. Review Compare plans, Find changes to try, Estate & beneficiaries, Plan history, Roth conversions and Market crash & other setbacks before a theme change. Check legends, borders, tints, hover, focus and disabled states as a set.

### Palette history

| Study | Primary action | Portfolio | Retirement | Tradeoff |
| --- | --- | --- | --- | --- |
| Coastal | `#005D62` | `#255EB4` | `#9E4B05` | Earlier light-header study. Check separation between light surfaces. |
| Midnight | `#194B99` | `#087887` | `#9E4B05` | Dark navigation and a wide plot favor comparison. Keep the active row quieter than the next step. |
| Heritage | `#15477F` | `#276344` | `#8B4926` | Warm paper and ruled sections. Use words to distinguish a green series from a positive outcome. |
| **Sage · selected** | `#123C34` | `#123C34` | `#56645E` | Pale green canvas, white panels and a forest-green outlook. Use a distinct marker for the year being reviewed. |

## Type, spacing and numbers

- Use `--display-font` (Bricolage Grotesque) for the brand, page titles, Summary result and featured figures. Use `--body-font` (Instrument Sans) for navigation, controls, body text and tables. Both variable fonts load locally. For new work, aim for 16px body and input text, 14px supporting labels and a responsive 30–52px for the primary result. Some current captions are 12px. Keep essential information out of small captions.
- Use 4px increments where practical. Start with 8px between related controls, 16px inside groups and 24–32px between sections. Let text wrap at high zoom. Retain existing component geometry when making a color-only change.
- Use tabular numerals and align comparable money columns to the right. Preserve signs, precision and existing formatters. State the time period, age or year, relevant household member and dollar basis. Keep exact values available in detail views.
- Label forecasts as projections. Distinguish a plan ending at age 95 from a shortfall at age 95. Never invent a zero for missing information or show a favorable result without its required assumptions.

## Compact laptop layout

The [layout switch](../src/ui/useCompactLayout.js) applies the [compact styles](../src/styles/compact.css) on screens at least 1,200 CSS pixels wide and 600–1,000 CSS pixels high, including both endpoints. It requires Standard text size with “Give controls more room” off. Guided and Compact views both support this layout, including increased contrast. Other windows and print keep the regular layout.

The following exceptions apply only in compact laptop windows.

- **Back and Save.** Put Back beside the planner title. Keep the full destination in its accessible name and tooltip. Put the save status, Revert changes and Save before the plan picker. Tint the header for unsaved changes and keep the warning icon and words. Let groups wrap when needed. Use the measured header height for section jumps and sticky controls.
- **Page tools.** Keep the page title, tools and dollar switch together. Let long titles wrap. Open “On this page” below its button without moving the content. Keep the guide and missing spending prompts full width.
- **Long pages.** Put Top and Scroll down below the menu, matching its width. When the menu is collapsed, restore the controls and space in the right margin. Keep Quick edits beside the results in a 272 px column.
- **Menu groups.** Allow 36 px minimum heights for top-level rows and 32 px for page rows. Keep names, icons and keyboard focus visible at all menu widths.
- **Summary.** Lead with the view switch, page tools and dollar switch. Keep “Start with Basics” or the next unfinished step visible in the toolbar. Show the full outcome and four figures above the portfolio chart. Place Plan setup immediately after the chart in reading and keyboard order. Preserve the expanded chart size.
- **Edit my plan.** Keep plan status, Things to check and Plan setup in a 300 px sticky panel beside the form. Allow the panel to scroll when expanded. Open the full review list above the form. Keep the form at two columns where space allows and stack fields when the form is 660 px wide or narrower.
- **Review balances.** Start the account groups beside a 300 px column on the right that shows the opening totals and color key. Keep the column below the header as the reader scrolls. Let the column scroll independently when space is short.
- **Healthcare entry.** Show “Enter healthcare costs” on the page shortcut. Keep “before and after Medicare starts” in its accessible name.

## Interaction patterns

- **Search.** Show the best match first. For a couple, identify each person and keep their settings separate. Use the current plan for value previews. Open the matching field without changing it. Group remaining matches by task and keep every group reachable by keyboard. Use the shared forest-green selection border, clear section headings and visible focus. Maintain [field shortcuts](../src/ui/searchFields.js) alongside form labels and [search wording](../src/ui/predictiveSearch.js) alongside the catalog.
- **Long pages.** Center “Top” and “Scroll down” vertically in the right margin of the workspace, below the sticky header. On narrow or short screens and with larger text, center them in the bottom strip. Show the position and visible share of the page between them. Keep the buttons in place when “Scroll down” changes to “End of page”. Search results use their own “More results” control. Hide these controls when the content fits and in print. Keep the native scrollbar and respect reduced motion.

- **Sections.** Use the [shared section styles](../src/styles/sections.css) for setup, costs and planning panels. Use white panels, bold sentence case and light rules between related rows. On Spending, leave 28px above each new group heading and 12px between its introduction and the first row. Keep selected details pale green and retain borders on editable fields.
- **Edit my plan.** Use [SectionRow](../src/ui/SectionRow.jsx) on the existing button or native summary. Keep the title at the left, the [current value](../src/ui/sectionSummaries.js) at the right and the green arrow last. Use 16px semibold tabular figures and a quieter 14px second line. Keep account descriptions visible. Show the value when closed and while editing. Keep unapplied previews inside the form. Place “1 to check” or “Must fix” beside the title using the warning colors. Only show items from Things to check for that section and person. The accessible name is the title alone. Connect descriptions, checks and amounts with `aria-describedby` and leave live announcements off.
- **Narrow sections.** At a panel width of 580px or less, stack values under the title, align them left and keep the arrow at the top right. Allow names and amounts to wrap. Rows are at least 56px high, or 64px with roomier controls. Check the laptop side panel, phone, keyboard focus, large type and contrast together.
- **Summary.** Place the setup strip below the outlook. Use one white panel for each chart and a pale inset for the selected year. Keep dates and exact amounts available in text. Use a light rule above each cost and funding row and a heavier ink rule above totals. Show the year’s withdrawal order in numbered pills with the first step in forest green. Proportional accounts share a single priority, so their pills have equal emphasis and no numbers. Place settings and included withdrawals side by side underneath. Stack columns and wrap pills on narrow screens.
- **Portfolio explanation.** Keep the growth, inflation and ending-value figures together on one uninterrupted pale green background. Use three columns above the two-column list of questions, with a tinted Roth note below. Keep estimate notes in a separate white panel. Finish with a forest-green next steps panel. Preserve the accessible settings export.
- **Opening a page.** Start with subsections folded, including on a fresh visit to a page already in memory. Search, review links and direct section links open the destination and its parent sections. Focus the matching field or heading. Keep edits intact when sections close. Open a newly added item for editing.
- **Milestones.** Use the [Financial timeline events](../src/ui/timelineModel.js) for the three Summary charts. Match each event’s [icon](../src/ui/MilestoneIcon.jsx) on its chart, dated label and timeline. Show a flag for retirement, a diamond with a plus for inheritance and a house for a home sale. Keep the icons above the plot and separate from the selected year line. Stack icons for nearby or shared years. Check the first and last years, a custom range, both partners and narrow screens. Keep a dated text label and keyboard access for each event.

- **Revert changes.** Beside Save, offer to restore the last saved figures or a new plan’s starting figures after an edit. Confirm before discarding edits. A new or imported plan still needs its first save.

- **Home sales.** Mark the projected sale with a house and a dashed line. Pair it with a visible date, age, dollar basis and amount added to the portfolio. Let people select the year without hovering. Use the scheduled January deposit, including a sale with $0 kept. Never stack this deposit with withdrawals or year-end assets. Keep additional property sales separate.

- **Portfolio figures.** Follow the [financial vocabulary](WRITING_GUIDE.md#financial-vocabulary) in controls, charts, hover text, tables, reports and exports. Keep the year-end portfolio value beside the selected year and age. Provide a keyboard-accessible breakdown by account type, with the applicable debt deduction and a separate section for annual cash flow. Use the same dollar basis and account colors throughout.
- **Tooltip markers.** Use the plotted series color and shape beside each label, including zero amounts. Copy the stroke pattern for a dashed line and the fill for a bar or stacked area. Keep text in the shared ink color and right-align the numbers. Match the chart key and selected-year list. Use [ChartTooltip and SeriesMark](../src/ui/ChartTooltip.jsx) for Recharts. Check narrow screens, high contrast, keyboard focus and mixed bar and line charts.

- **Annual comparisons.** Use distinct line patterns and selectable labels for overlapping amounts. Reserve stacked bars for amounts that add up. Explain the selected-year marker. Check a long projection at intermediate widths, a single year and periods with all zero values.

- **Years and ages.** Every projected year should show the age reached that year. Show both ages for couples, primary first. Use `src/ui/yearLabels.js` with the matching projection or plan for labels, date ranges, markers, tooltips, tables, printed reports and selectors. Label each plan separately when ages differ. Keep real historical market dates, record timestamps and statutory reference years distinct from the projection calendar.
- **Hover and touch.** Include the year with age, meaningful series names and formatted amounts. Keep units and the dollar basis clear. Reduce the number of ticks before shortening a label. Check the first and last years, zero values, a couple with different ages, narrow widths and large type.

- **Menu groups.** Keep two levels on desktop and mobile. Summary, Estate & beneficiaries and Reports open directly. Place Estate & beneficiaries immediately below the Timeline & results group. Edit my plan, Timeline & results, What if?, Tax & healthcare projections and Saved plans each reveal their pages. Start with the current group open. Respect manual choices and provide Expand groups and Collapse groups. Mark the current page with forest green, white text and `aria-current`. Use the same [menu map](../src/ui/navigation.js) for both views.
- **Menu icons.** Pair each top-level destination and group with a 20 px outline icon on desktop and mobile. Use the label color, keep the full name visible and hide the decorative icon from assistive technology. Rotate only the disclosure arrow when a group opens.
- **Current section.** Place **On this page** in the [page toolbar](../src/ui/PageNavigation.jsx). Register destinations in `src/ui/pageLinks.js` or the settings and cost section lists. Share the report catalog with search. Mark the current section with a sage fill and green edge. Update it as the reader scrolls without moving focus or adding Back steps. Check conditional results, the last section and Back. On phones the sticky Menu button names the page. Keep focus inside the open menu. Escape returns to the opener. After a choice, focus the destination.
- **Report updates.** Show one active section at a time with the years, units and included section count close by. Selecting a new section should reveal it in the same space and announce the change. Keep keyboard focus usable and offer Undo for edits. Check the full document, CSV and print against the entire selection.
- **Exploring a year.** Pair clickable chart points with a year picker or keyboard controls. Give exact figures and the dollar basis in text. Keep selected dates when following a link and coming back. Distinguish statement dates from projected year-end balances, and previews from the open plan.
- **Year by year.** Put Year summary, Account activity and Income and taxes in one segmented control directly below the age and year. Use a white selected segment with heavier text on a sage track and a separate keyboard focus ring. Keep the choices in reach while scrolling when space allows. Wrap labels or stack the choices at large text sizes. The menu and tabs switch views within the same year without adding Back steps. End each detail view with **Back to Year summary** and restore focus to that tab. Use **Back to plan summary** for a return to the whole plan. Keep all three views in print and hide the controls.
- **All years.** Use Compact view for totals. In Full detail, list active income sources and account withdrawals by name, with a right-aligned amount for each. Reserve sage and blue bands for column headings. Show Roth conversions separately and place the account bar with the year-end portfolio value. Give deposits and shortfalls room below the year’s figures. Keep headings visible when comparing years. Stack labeled figures on narrow screens. Offer separate columns for comparing sources and a breakdown by person for couples. Keep the year visible during horizontal scrolling and include the full breakdown in print.

- **Setup.** Keep the starting step visible for a new user. Show progress in words, such as “2 of 6 reviewed”. Keep “Start with Basics” or the next review step prominent. Preserve access to sample and import.
- **Related views.** Put Summary, Financial timeline and Year by year in one switch near the title on all three pages. Preserve the selected year. Keep This year’s checklist in Timeline & results. Show the current view on a white segment against sage. Keep focus distinct from selection. Aim for 44 × 44 CSS pixels per control. Let names wrap at narrow widths and larger text sizes.
- **Guidance.** Guided shows page instructions and a short question per destination. Compact uses the same map. Keep links in screen order. Put section questions in `src/ui/sectionHints.js` and associate them with `aria-describedby`. Keep Search, Help and Plan actions visible. Put the view switch, reading preferences and existing AI sharing notice in Help. Keep PDF shortcuts beside the page title and custom printing in Reports.
- **Back and Save.** Keep one visible strip near the top center with a curved arrow and green outline for Back, the current location and the save status. Restore focus and scroll position on return. For an unchanged saved plan, show “All changes saved” without a Save button. After an edit, show a warning strip, an icon, “Unsaved changes” and a forest-green Save button. Hide the button again after saving or undoing all edits. Keep “Save plan” for first saves and “Save as new…” for forecast previews and edits to protected plans. Keep the draft when changing views. Use tab storage for reload recovery and keep the saved plan separate. Confirm destructive changes inside the planner. Avoid browser prompts.
- **Account entry.** Accounts & contributions opens Review balances. Pair it with Edit balances & contributions. The color bar and its key group balances by account type across all owners. Label each type with its share of all account balances before credit card debt. Hide both when there are no balances. Edit links take the reader directly to the matching owner and field. Put inherited account terms and dates in Inheritances & other changes. Count only assets already held in opening balances. Keep search, navigation and summary links pointed at the same forms.
- **Editable rows.** Use [EditSummary](../src/ui/EditSummary.jsx) for a single item inside a section, such as an inheritance or the combined credit card balance. Keep the name and amount visible alongside an outlined Edit action. The whole row responds to a click, Enter or Space. Show Close while open. On a long form, provide Done at the bottom and return focus to the row. In a group of named accounts, make each Edit link open the matching entry. Keep read-only breakdowns free of edit actions.
- **Important amounts.** Label every amount. Use dark green for income and new deposits, rust for spending and taxes, and blue for withdrawals, contributions and transfers between accounts. Use light blue for transfers on the dark outlook. Reserve red for uncovered costs. Keep the labels meaningful in print and when colors are unavailable. The number key in Summary and Year by year explains the distinction.
- **Healthcare entry.** Place **Enter healthcare costs** directly after Spending in **Edit my plan**. Highlight the shortcut while reading that section of Spending. Link to the same form from Projected healthcare costs and Tax, Roth & HSA settings. Show the two yearly amounts together, each with the dates it covers. Stack them on a phone. Keep separate amounts and Medicare start dates for each person.
- **Forms.** Place a permanent label and unit beside each editable field. Keep computed values visually separate. Support typing, clearing, pasting and keyboard adjustments. Allow temporary partial entries without recalculating from invalid data. Explain how to fix an invalid value beside the field.
- **Decisions.** Distinguish a preview from applying changes or saving a separate scenario. Explain unfamiliar terms with a brief example. Keep help available in both views without obscuring the primary action.
- **Charts.** Label the series, units, endpoints and significant dates. Combine a solid baseline with a labeled dashed alternative. Include text or table access for touch and keyboard users. Use a labeled marker for a shortfall. Keep important labels available when the plot narrows.
- **Originality and privacy.** Use references for research. Keep original layouts, wording and artwork. Use fictional data in shareable examples. Keep operation local and add no new AI features, external font calls or tracking.

- **Roth conversions.** Put **Compare Roth options** and **Edit yearly amounts** at the top of **Tax, Roth & HSA settings**. Keep amounts by age available. Pair each projected transfer with the reason for that amount, including skipped years. Use **See how I’d pay the tax** to open the comparison of taxes, healthcare and funding sources for the selected year. Explain **Apply to current plan** and **Save a separate plan** before the user chooses. Keep previews separate from the working plan and confirm before replacing its schedule.

## Before handing off a change

- Check text against its actual background. Target at least 4.5 to 1 for normal text and 3 to 1 for large text and essential graphical cues. Retest gradients, focus, overlays and adjacent colors in context. Use words or shape alongside color.
- Check keyboard-only use, visible focus, 200% zoom, a narrow phone and a desktop. Keep horizontal scrolling inside wide tables. Check grayscale and print when relevant.
- Exercise the affected flow with a new plan and an existing plan. Include incomplete inputs, a healthy projection and a shortfall. For navigation, try Summary → Roth conversions → Roth settings → Back. For numeric inputs, clear and retype the Social Security start age.
- For app changes run `npm test`, `npm run lint` and `npm run build`. Compare the same plan before and after a styling change. Verify the figures, exports and save behavior are unchanged. For guide-only edits, verify links and the offline preview.

## Design references

[Visual hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/) and [IBM Carbon color roles](https://www.carbondesignsystem.com/building-blocks/foundations/color/overview) inform action emphasis. [Morningstar](https://designsystem.morningstar.com/whats-new/blog/a-new-beginning-for-data-visualization-at-morningstar/) informs financial chart consistency. See W3C guidance for [older users](https://www.w3.org/WAI/older-users/), [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) and [alternatives to color alone](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).

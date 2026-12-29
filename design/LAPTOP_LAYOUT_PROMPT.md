# Prompt: compact laptop layout (Option A)

Copy everything below the line into a new coding session opened in this repository.

---

Add a compact layout for laptop windows to Retirement Planner. Read `AGENTS.md`, `design/STYLE_GUIDE.md` and `design/WRITING_GUIDE.md` first. The user has approved this design, including the style guide changes in step 9.

Line numbers refer to commit `73ef265`. Search for the quoted names if they have moved. Work on a new branch. Don't commit or push until the user asks.

## The problem

Laptop windows are short. Headers, notices and status rows use most of the first screen. The page's own content starts at these distances from the top, measured with the sample plan at 1536 × 780:

| Pages | Content starts at | Main causes |
| --- | --- | --- |
| Edit my plan: Basics, Income, Spending, Enter healthcare costs, Tax, Roth & HSA settings, Inheritances & other changes | about 660–690 px | Two header rows, setup strip, title, toolbar, status row, intro, “Things to check” panel |
| Accounts & contributions, Financial timeline, Year by year | about 360 px | Two header rows, title, toolbar, status row |
| Other result, What if?, tax, saved plan and report pages | about 353 px (Compare plans 309 px) | Same |
| Summary: the portfolio chart panel | about 896 px | 470 px result banner, then the setup strip |

## Scope

- Layout only. Don't change calculations, saved data, exports, field names, routes, page order or print output.
- Add no dependencies and no AI features.
- Outside compact mode, every page must look and behave exactly as it does now. That includes tall desktop windows, tablets and phones.
- Reuse the existing components and color, radius and font variables. Don't build second copies of forms, the setup checklist or the review list.

## 1. One switch for compact mode

Create `src/ui/useCompactLayout.js`, a small hook that returns true when both conditions hold:

- `matchMedia('screen and (min-width:1200px) and (min-height:600px) and (max-height:1000px)')` matches, and it updates on change.
- `reading.size` is `standard` and `reading.space` is off. App already holds both (`src/App.jsx:3113`). Pass them in.

In `App.jsx`, add the class `compact-layout` to `.planner-app` when the hook returns true. Put all the new CSS in `src/styles/compact.css`, scoped to `.compact-layout` and wrapped in `@media screen`. Import it last in `src/index.css`. Don't repeat the media query in CSS. Component stylesheets load separately, so check that the compact rules win and raise specificity where needed, without `!important`.

## 2. One header row

Today `.planner-header` (73 px) and `.planner-actions` (59 px) are separate sticky rows (`src/App.jsx:4312` and `4354`).

In compact mode:

- Render `trail.controls` inside `.planner-header`, right after the `h1`. Render the save status, Revert changes and Save buttons there too, just before `.plan-selectors`. Only one copy may exist at a time, because `#save-current-plan`, `saveStateRef` and the live status must stay unique.
- Leave `<ScrollCue/>` inside `.planner-actions`. An existing rule in `PlannerTrail.css` collapses that row when it holds no Back or Save controls.
- Header padding is about `7px 20px`, with a total height of 60–72 px.
- Move the button, `.return-back`, `.return-forward`, `.plan-save` and unsaved-warning styles that depend on `.planner-actions` so they also apply in the header. Unsaved changes tint the whole header with `--warning-bg` and keep the icon and the words “Unsaved changes”.
- Cap the Back label at about 200 px with an ellipsis. Keep the full text as its accessible name and `title`.
- Hide `.return-current` visually, but keep it in the DOM for screen readers. The page title and menu already show the location.
- Hide the Ctrl K hint and the visible “Plan” label. The plan picker already has an `aria-label`.
- If the controls don't fit, such as unsaved changes beside a long plan name, let the header wrap to a second row. Never clip or overlap.

The measuring effect after `revertChanges` (`src/App.jsx:3354`) sets `--workspace-header-height`. Section jumps, sticky panels and Back depend on it. Confirm it is correct after entering and leaving compact mode and when the header wraps.

## 3. Page heading, on every page except Summary

In `.workspace-heading` (`src/App.jsx:4487`):

- Put the title, `.page-navigation` and the dollar switch on one row. Let them wrap when a title is long. Remove the toolbar's border and negative margins.
- The open “On this page” list becomes a panel positioned under its button, so it doesn't push the heading apart. Keep Escape, focus return and `aria-expanded` as they are.
- In the healthcare shortcut (`src/ui/PageNavigation.jsx`), show “Enter healthcare costs” and keep “before and after Medicare starts” as screen-reader text. Browser tests look for the full name.
- On result pages, keep the `CompactOutlook` status as one slim row under the title. Its links need at least 32 px of height.
- Workspace padding is about `14px 24px 32px 20px`. The 72 px right margin is no longer needed once step 6 moves the scroll controls.
- Leave the Guided page guide (`pageHelp`) and missing-spending prompts full width under this row. They can push content lower.

## 4. Side panel on the edit pages

This applies when `activeTab === 'settings'`. The panel holds, in order: plan status, things to check, and Plan setup.

Use the existing `.dashboard-overview.is-secondary` element as the panel. It is always mounted and already contains `PlanSetup`. Keep `PlanSetup` in the same place in the React tree, since moving it would lose its open state.

- Make `.workspace-settings .workspace-content` a grid: `minmax(0,1fr) 300px` with a 20 px gap. Notices, `.workspace-heading` and `.next-steps` span both columns. `.settings-view` goes in column 1 and the panel in column 2 of the same row. Set the visual order with explicit grid rows.
- `RetirementOutlook.css` gives this element `display:contents` and hides every child except `.plan-setup`. Override both. Also reset its `max-width`, `margin:auto` and padding from `dashboard.css` and set `width:100%`. Otherwise the panel collapses to a sliver.
- Make the panel `position:sticky`, with `top` based on `--workspace-header-height`. Limit its height to the window and let it scroll when its contents are taller.
- **Plan status:** in compact mode, render `CompactOutlook` here instead of in the heading. Keep the current wording, including the couple and market shock text, and the “Full outlook” link.
- **Things to check:** show the count once, with the existing action that opens the review list. If anything must be fixed, show “We need more information” here too. Show nothing when the count is zero.
- **Plan setup:** stack the progress, “Mark as reviewed” and “How complete is my plan?”. Style the open checklist, the Guided steps and the completeness list for a 300 px column. The current narrow rules respond to the width of the whole workspace, so they won't apply by themselves.
- **Desired spending banner:** `spendingNotice` shows today on every edit page except Spending. In compact mode, pass it to `PlanSetup` through its `spending` prop, as Summary does, and remove the full-width copy. Keep “Edit in Spending”.

The review list itself (`details.plan-review` in `src/ui/PlannerWorkspace.jsx:331`) stays above the form. In compact mode, hide it with CSS while it is closed. The menu's “Things to check”, search and the panel link all open it through `historyRequest`, which must still reveal it, scroll to it and focus its summary.

In `.settings-heading`, put “Page 5 of 6” and the description in one flowing line, and keep the page number from wrapping.

Leave the form at its current two columns and 1,120 px maximum width.

## 5. Summary

Keep every figure, sentence, link and button.

- **Top row:** place the Summary, Financial timeline and Year by year switch, the page tools and the dollar switch on one row. Hide the small “Summary / plan name” heading visually, but keep it focusable because Back and Skip use it.
- **Result banner** (`src/ui/RetirementOutlook.css`): one-line headline of about 32 px, 15–16 px supporting text, and the two actions side by side at the right. Reduce padding. Keep the “Steady returns · Possible shortfall” status visible, for example as a small label beside the headline. Test the funded, caution, shortfall, missing-spending and invalid versions.
- **Four figures:** show the label, value at about 24 px, basis and link in two or three short lines. The info button must not overlap the value, and “Compare Roth options” must not wrap at 1536 px.
- **Chart panel** (`src/ui/ProjectionExplorer.css`): reduce padding, use a 20 px heading and hide the intro sentence visually. Set `.pv-graph` to `calc(clamp(230px, 100dvh - 560px, 385px) + var(--milestone-space, 0px))` and adjust the 560 px if needed. Leave the Expand view as it is.
- **Plan setup:** move it directly below the chart panel in compact mode. Focus order must match what people see, so render the chart before `PlanSetup` in the DOM without remounting either one when the page changes. Give both stable keys if you reorder them.

## 6. Scroll controls

`src/ui/ScrollCue.jsx` stays as it is unless testing shows a bug. In compact mode, use CSS to place Top and Scroll down in a horizontal bar at the bottom left, under the menu:

- Match the sidebar's left edge and `--sidebar-width`, including windows wider than the 1,800 px workspace. That variable is set on `.planner-workspace`, so also expose it on `.planner-app`.
- The component already sets `--cue-height` when the bar is horizontal, and the sidebar and Quick edits subtract it from their height. Check that the menu ends above the bar.
- Remove the full-width background strip that the base style draws behind the bar.
- When the sidebar is collapsed, return the controls to the right margin and restore that margin's space.

## 7. Menu

In `src/ui/PlannerNavigation.css`, compact mode only: top-level rows at least 36 px high and page rows at least 32 px. Keep the two levels, icons, full names, resize handle, Expand groups and focus ring. Keep the 180–360 px sidebar range.

With one group open, the menu should fit without its own scrollbar at 1789 × 909. At 1536 × 780 it can still scroll.

## 8. Quick edits

Opening Quick edits at 1536 px cuts the content from 1,165 to 857 px. In compact mode, make the panel about 272 px wide and use the space freed on the right. Keep it docked, so people can see results change. It must not overlap the content or the scroll controls. It never appears on the edit pages, so it won't compete with the side panel.

## 9. Update the style guide

Change these rules in `design/STYLE_GUIDE.md` and note that they apply to compact laptop windows only: **Back and Save**, **Long pages**, **Summary** (setup strip position), **Menu groups** (row heights) and **Healthcare entry** (short label). Describe the side panel and when compact mode turns on. No colors change, so `design/palette.html` needs no edit.

## Targets

Use a saved plan in Compact view with standard reading size and no unsaved changes. Measure from the top of the window with the page scrolled to the top.

| Page | 1536 × 780 and 1789 × 909 |
| --- | --- |
| Edit pages: top of the white form panel | 230 px or less |
| All other pages: top of the first content panel | 240 px or less |
| Summary: top of the chart panel | 440 px or less, with the full chart plot visible |

A rough prototype in the running app reached 223–227 px on Tax, Roth & HSA settings, 227 px on Year by year and 408–430 px on Summary. If a target conflicts with readable text or a working control, keep the text or control and report the difference.

## Checks

1. Run `npm test`, `npm run lint` and `npm run build`. Note any failures that existed before you started.
2. Add a small test for the compact-mode decision. Put the decision in a plain function so it runs under `node --test`.
3. Many `tests/*.browser.cjs` files use windows 1366–1440 px wide and 800–960 px high, so compact mode will be on in them. Expect to update the scroll control position checks in `predictive-search.browser.cjs` (about lines 39–50). Review `header-menus`, `planner-menu`, `plan-views` and `summary-charts` too. Keep the old checks by also running them at 1440 × 1100. Change a check only where the approved design changed. These tests need Playwright, which isn't installed in this project. If it isn't available, say so and don't add it.
4. Check all 28 menu destinations at 1366 × 700, 1536 × 780 and 1789 × 909. Then confirm nothing changed at 3168 × 1348, 1440 × 1100, 1024 × 768 and 375 × 812.
5. Try each of these in compact mode:
   - New, sample, saved, single and couple plans, with funded and shortfall results
   - Unsaved changes with a long plan name and Back visible
   - Guided and Compact views
   - A forecast preview, a market shock, a missing budget and an invalid entry
   - Sidebar collapsed, at 180 px and at 360 px
   - Quick edits open
   - Reading size and roomier controls turned on, which should switch compact mode off
6. Test Back, search and “On this page” jumps. The target must land below the header with focus in the right place. Try Summary → Roth conversions → Roth settings → Back.
7. Resize across the compact threshold while a form section is open and has an unsaved edit. The edit and the open section must survive.
8. Use only the keyboard. Check visible focus, 200% zoom, strong contrast and print.

Finish with the measured numbers for each page, screenshots at 1536 × 780 and 1789 × 909 for Summary, Tax, Roth & HSA settings and Year by year, a list of changed files, and anything you couldn't check.

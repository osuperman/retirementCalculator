# Sage visual review · Retirement Planner

final result: passed

The supplied reference, `Summary page.png`, is a 1440 × 6972 raster. The comparison uses one source pixel per CSS pixel. The [desktop capture](output/playwright/summary-review.local/funding-final-1440.png) is 1440 × 7153 from a 1440 × 1000 viewport at device scale 1. The [phone capture](output/playwright/summary-review.local/funding-final-390.png) is 390 × 13564 from a 390 × 844 viewport at scale 1. These local screenshots use a fictional saved plan, Beginner view, Expected forecast and future dollars, starting at age 52 in 2027 and ending at 90. They are excluded from source control.

## Reference comparison

- **Funding.** The [initial implementation](output/playwright/summary-review.local/funding-before.png) lacked row dividers and rendered withdrawal priority as a line of text. Compare the [revised section](output/playwright/summary-review.local/funding-final-accounts.png) with the supplied 1318 × 806 and 1404 × 694 examples. The two ledgers now have thin row rules and heavier total rules. Numbered pills follow the selected year's actual order, with the first priority in green. A proportional strategy uses equally weighted, unnumbered pills. Settings and included withdrawals sit below. The [phone layout](output/playwright/summary-review.local/funding-final-accounts-phone.png) stacks the columns.
- **Portfolio.** The 830 × 504 detail reference shows three prominent figures on one pale green surface. The [desktop result](output/playwright/summary-review.local/funding-final-portfolio.png) uses three columns for growth, inflation and ending value, two for account questions, and a single tinted Roth note. The [phone version](output/playwright/summary-review.local/funding-final-portfolio-phone.png) preserves reading order.
- **Summary.** Comparing the [first pass](output/playwright/summary-review.local/funding-pass1-1440.png) and the full reference exposed differences in the placement of financial notes, forecast rows, chart legends and closing actions. Notes now follow the first plot when present. The [chart](output/playwright/summary-review.local/funding-final-plot.png) pairs ages with years and a ruled detail panel. The outlook, setup strip, forecast bars, account and cash flow charts, estimate notes and settings export follow the reference sequence.
- **Shared styles.** The palette uses the existing pale green canvas, white panels, dark green selection and lime action accent. The locally bundled Bricolage Grotesque and Instrument Sans fonts, existing icons and live charts remain in use. No screenshot is embedded in the interface. The [first visit](output/playwright/summary-review.local/funding-start-after.png) and [reading controls](output/playwright/summary-review.local/funding-start-reading.png) share the same segmented choices. All 20 default color checks passed in the [offline preview](design/palette.html). Grayscale, color editing, download, import and reset were exercised.

## Application coverage

The walkthrough opened all primary navigation destinations, all six information pages, the three single-year tabs, and both all-years views. That gave 30 distinct views. Each was checked at 1440, 390 and 320 CSS pixels, including a pass with extra-large type, increased contrast and roomier controls together. No page-level horizontal overflow remained in that walkthrough.

| Screens | Local captures |
| --- | --- |
| Summary, setup, accounts and timeline | [Desktop](output/playwright/summary-review.local/funding-after-gallery-desk0.png) |
| Year views, decisions, tax, healthcare, Roth and annual actions | [Desktop](output/playwright/summary-review.local/funding-after-gallery-desk9.png) |
| History, reports, estate, scenarios, forecasts, stress tests, guardrails and spending comparisons | [Desktop](output/playwright/summary-review.local/funding-after-gallery-desk18.png) |
| Ways to improve, market risk and full year detail | [Desktop](output/playwright/summary-review.local/funding-after-gallery-desk27.png) |
| Phone layouts and chart popups | [First 15](output/playwright/summary-review.local/funding-after-gallery-phone0.png) · [Remaining 15](output/playwright/summary-review.local/funding-after-gallery-phone15.png) · [Account tooltip](output/playwright/summary-review.local/funding-tip-1.png) · [Cash flow tooltip](output/playwright/summary-review.local/funding-tip-2.png) |

The second pass corrected mobile heading breaks, Back and Save wrapping, oversized insets in Estate and legacy, and popups that could extend beyond a narrow plot. Keyboard checks covered search, help, switching years, showing unused accounts, withdrawal settings and returning to the same selection, plus Roth explorer → settings → Back. The reduced viewport check used 720 × 500 CSS pixels at device scale 2 to simulate 200% on a 1440 × 1000 screen. Print checks confirmed that closed funding and phase explanations render and the settings export remains available. Individual PDF page breaks were not reviewed.

## Differences and verification

The app retains its current wording, including “How expenses are covered” for the reference’s “Why these accounts?” panel. Amounts, notices, years and chart scales come from the active projection. The figures in the screenshots therefore vary with the test plan. The app retains navigation arrows, keyboard-accessible year pickers, the scroll aid and event controls. These and wrapping account for differences in document height. Other pages use the Summary as a style reference. Their individual layouts have no separate reference images.

The same saved fixture produced identical exported settings, stored plan data and funding amounts before and after the styling work. New, saved, sample, couple, shortfall, reserve and proportional cases were exercised. The production build, unit suite and all 14 browser suites passed. The browser checks used isolated local Edge sessions. The review covers primary screens and selected interactions, not every possible combination of settings or device.

---

# Heritage design QA

final result: passed

The selected reference is the third mockup, [Heritage](C:/Users/steph/.codex/generated_images/01a2a883-b205-7921-a2d8-08e1f22ad921/exec-0cac9455-d1f5-407b-b95f-94439f646dfb.png). The production UI was checked in an isolated Edge session using the local sample plan. Screenshot paths below are local QA evidence and are excluded from the commit.

## Full screen and focused checks

- [Funded Summary](output/playwright/heritage-final.png) and the reference were reviewed together at 1586 × 992. The implementation used a 1586 × 992 CSS viewport at device scale 1. The reference is a 1586 × 992 raster treated as one pixel per CSS pixel. Both show Advanced view and future dollars. The mockup uses illustrative figures. The sample uses Optimistic to reach the same funded state and retains its forecast banner, extra actions, notices and explanations.
- The forest masthead, warm tan navigation, blue setup action, ivory canvas, serif result, sage panel, green savings line and copper milestone and rules match the selected direction. Existing icons, density and navigation controls remain. Compact toolbar and data labels use the application sans-serif for readability.
- The [first pass](output/playwright/heritage-v1.png) showed an undersized Summary title, small help actions and small chart ticks. The final pass restored heading scale, increased label sizes and added funded endpoint marks. Labels near the retirement annotation are suppressed. The [phone chart](output/playwright/heritage-mobilechart.png) moves the date below the plot and keeps the final value in text. The [phone layout](output/playwright/heritage-phone.png) gives the setup action a full row.
- In the [expected forecast](output/playwright/heritage-shortfall.png), the age-91 shortfall and four Summary values matched the [pre-change sample](output/playwright/heritage-before.png). A shortfall uses a rose panel and explicit wording. [First use](output/playwright/heritage-start.png) also carries the chosen heading, background and action colors.
- Tested forecast switching, Roth search, Roth explorer to settings and back, setup to Basics and back, and viewport widths from 320 to 1586 CSS pixels. No page exceptions or horizontal document overflow occurred in these checks. The [offline palette](output/playwright/heritage-colors.png) passed download, reopen, invalid input, reset and grayscale checks.

These are targeted checks in Edge. Other browser engines, every saved plan and printed report appearance were not independently reviewed for this change.

---

# Year-by-Year Detail design QA

final result: passed

Scope: existing production table styling and composition tooltip, preserving simulation data and optional columns.

Source: C:/Users/steph/AppData/Local/Temp/codex-clipboard-14cfe258-5df2-48d5-8dd0-98c27284b5b7.png (2274 x 1150 raster; supplied standalone table reference).

Implementation: C:/Users/steph/.codex/visualizations/2026/09/10/01a08b50-82a2-7f80-9d67-dc343b880441/year-table-desktop.png. Desktop viewport 2048 x 1036 CSS pixels. Existing app content width is 1744 CSS pixels; the reference fills its image. Compared together in the same tool input, accounting for the app shell and narrower content frame, without claiming pixel equality. Both show nominal dollars, including overlapping ages 72-78. The live table retains all retirement years; the reference begins at age 72. Account composition uses actual model balances, not the illustrated segment proportions.

Focused evidence: C:/Users/steph/.codex/visualizations/2026/09/10/01a08b50-82a2-7f80-9d67-dc343b880441/year-composition-tooltip.png. Hover over age 72 shows four balances totaling $1,751,139. Today's dollars shows $788,344 with unchanged percentages. Values agree with the existing selected-year inspector.

Typography: retained app font and compact numeric type, tabular figures, bold totals, uppercase spaced group headings. Spacing: rounded frame, padded header, wider bars and rows, five-year dividers. Colors: pale income/withdrawal/transfer/end-balance groups and purple/pink/green/amber account segments match the reference direction. Assets: no raster assets or new icons needed for this data table. Copy: preserved model-specific transfer descriptions and badge explanations; help is now collapsible. Kept optional legend accounts so actual model assets remain represented.

Comparison history: initial desktop comparison found the End of Year group label left-aligned. Scoped the left alignment to the Composition subheader; recaptured and compared with the source. No remaining actionable P0/P1/P2 findings for this scoped adaptation.

Verified interactions: actual pointer hover, click, keyboard Enter, Escape dismissal, badge help expansion/collapse, nominal/today's dollar switching, age-link inspector navigation, horizontal table scrolling. At 390 x 844, document width was 375 pixels (no page overflow); the 320-pixel tooltip stayed within the viewport. Default viewport restored. Browser console error log was empty.

Validation: 43 tests passed, including existing production diagnostics. Lint, production build and diff check passed; existing Vite deprecation/chunk warnings remain. No finance engine files changed. Couple-mode and optional pension/BCO rendering retained by code inspection but not separately exercised in the browser; native print not verified. Pre-existing unrelated local edits preserved. Changes are local and uncommitted.

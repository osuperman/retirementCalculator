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

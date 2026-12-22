# Configuration And Saved Values

The active app uses in-browser saved scenarios, not file-based config loading. It is
designed to be published as a public, client-only tool: a visitor's data never leaves
their browser (no server storage, no analytics of input values). The only feature that
sends data anywhere is the optional Ask AI tab, and only when the user actively uses it.

## Current Behavior

- The built-in default values live in `DEFAULT_INPUTS` inside `src/App.jsx`
  (couple-mode defaults in `DEFAULT_COUPLE_INPUTS` are derived from it). These
  ship in the **public** production bundle and are what new visitors and the
  Reset button see, so they must stay **generic and illustrative — never real
  personal financial data.**
- Each visitor can keep multiple **named scenarios**, each holding its own input set.
  Save, Save as new…, Rename, and Delete are in the Scenarios card in the sidebar;
  a compact Save button and the active-scenario indicator are in the header.
- Scenarios are persisted under the browser storage key `retirement-planner-store-v1`
  with the shape `{ version, scenarios: [{ id, name, inputs, savedAt }], activeScenarioId }`.
- Persistence uses `localStorage` (via `window.storage` when running inside a Claude
  artifact), so data survives closing and reopening the browser. If storage is blocked
  (private mode), the app still works for the session without persisting.
- On load, the active scenario's inputs are merged with the latest defaults so newly
  added fields still receive defaults.
- "Reset to defaults" reverts only the working inputs to `DEFAULT_INPUTS`; it does not
  delete saved scenarios. Deleting a scenario only affects the current browser.

### Migration from the old single-value format

Earlier builds stored a single input set under `retirement-planner-inputs`. On first
load that legacy blob is automatically migrated into one scenario named "My saved
values", and the legacy key is removed. No data is lost.

This means all saved values are local to the browser/profile where the app is opened.

## Reference Config Files

These files still exist as reference/example data:

- `src/config/defaults.json`
- `src/config/config.local.example.json`
- `src/config/config.local.json`, if you create one locally

The active React app does not currently import those JSON files. If file-based config loading is reintroduced, update this document and keep `src/config/config.local.json` gitignored.

`defaults.json` and `config.local.example.json` are committed and therefore
public — keep them populated with the same generic placeholder values as
`DEFAULT_INPUTS`. Put your own real numbers only in `src/config/config.local.json`
(gitignored) or in your browser's saved scenarios, never in the committed files.

## New Calculation Inputs

Recent model changes added or clarified these inputs:

- `rmdStartAge`: defaults from current age and projection start year; can still be overridden.
- `taxableAnnualTaxDrag`: estimated annual taxable-brokerage drag from dividends and turnover.
- `ssIncome`: interpreted as the annual full-retirement-age Social Security benefit in today's dollars; the app adjusts for early or delayed claim age.
- `householdSize`: used for HSA family/self limits, ACA FPL calculations, and Medicare enrollee count assumptions.

Contribution inputs are capped inside the model using current-law limits, even if the UI value is higher.

## AI Chat Environment

The Ask AI tab uses a backend endpoint so provider keys stay out of browser JavaScript.

Local development uses the Vite dev middleware in `vite.config.js`:

```text
OPENAI_API_KEY=sk-your-openai-api-key
OPENAI_MODEL=gpt-5.4-mini
LLM_PROVIDER=openai
```

Put those values in `.env.local`; do not commit that file.

### Production chat

1. Deploy the Pages function in `functions/api/chat.js` with [Cloudflare Pages bindings](https://developers.cloudflare.com/pages/functions/bindings/). Set encrypted secrets `OPENAI_API_KEY` and `CHAT_ACCESS_TOKEN`. Use a strong private passphrase distinct from your provider key and share it securely only with trusted users. Never expose either secret as a build variable.
2. Create a D1 database, execute [the quota schema](server/chatQuota.sql) in its console and bind it to the function as `CHAT_QUOTA`. The [prepared queries](https://developers.cloudflare.com/d1/worker-api/prepared-statements/) reserve up to six requests per minute and 100 per UTC day across the deployment. Only interval counters are stored in D1. Each request allows 32 KiB of JSON, a 1,500-character question and at most 2,200 output tokens. These limits do not guarantee a specific dollar amount. Set provider billing alerts and monitor usage separately.
3. On the same site use the default endpoint. For GitHub Pages set the Actions repository variable `VITE_CHAT_API_URL` to the HTTPS function URL and the function environment variable `CHAT_ORIGIN` to the exact trusted frontend origin, such as `https://example.github.io`, without a path or trailing slash. Redeploy after changes.
4. Review the data and allow sending in Ask AI. After the private endpoint requests authentication, enter the access code and resend. The code stays in memory for this chat. A missing binding or secret disables production chat. All calculations and local saving work independently.

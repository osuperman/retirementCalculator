# Predictive Search Implementation Plan

**Goal** Make a short search open the right setting or tool and keep related destinations easy to explore.

**Architecture** Keep the existing page search, glossary and routing. Add a local index of actionable fields plus intent ranking and grouped rendering. Derive a second way to edit the same Social Security age in Income.

**Tech stack** React, JavaScript, CSS, Vite, Node tests and Playwright.

## Global constraints

Preserve standalone operation, existing financial calculations, saved plans and workflows. Add no new AI features. Keep Heritage, plain language and current plan values separate from matching text.

### 1. Field and calendar shortcuts
- [x] Test `searchIndex(catalog, labels, inputs)` and `predict(index, query)` in `tests/predictive-search.test.mjs`. Check `assert.equal(predict(index, 'soc').results[0].key, 'ssYear')` before and after implementation with `node --test tests/predictive-search.test.mjs`.
- [x] In `src/App.jsx`, reuse NumberInput with `year = start - person.currentAge + person.ssAge`, the existing 62–70 limits and the existing ssAge update. In `src/ui/searchFields.js` map each enabled label to a field destination and an optional display value. Use the exact control to distinguish people.

### 2. Predictive ranking
- [x] Test named and role-based queries, editing, comparisons, reports, glossary, numeric years and typo suggestions. Verify legacy destinations remain present.
- [x] Use `src/ui/predictiveSearch.js` with `src/ui/plannerSearch.js` and `src/ui/helpSearch.js` to assemble, score and classify those destinations. Run `node --test tests/predictive-search.test.mjs tests/phase4-workflows.test.mjs`.

### 3. Interaction and handoff
- [x] In `tests/predictive-search.browser.cjs`, use `await search.fill('Social Security')` and `await search.press('Enter')` to check focus, linked age/year edits, keyboard control, responsive layout and household switching.
- [x] Render a best match and grouped results in `src/ui/PlannerSearch.jsx` and `src/ui/PlannerSearch.css`. Preserve the search shortcut, Escape and active option. Match `design/STYLE_GUIDE.md` and update search guidance.
- [x] Run `npm test`, `npm run lint`, `npm run build` and `node tests/predictive-search.browser.cjs`. Verify existing browser workflows and isolate any unrelated checkout changes before handoff.
- [x] Use `src/ui/ScrollCue.jsx` and `src/ui/ScrollCue.css` for the page and search panel. Check independent scrolling, position, end state, return to top, print and short results.

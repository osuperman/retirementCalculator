import { PAGE_TITLES, SETTINGS_PAGES } from './navigation.js';

export const steps = [
  ...SETTINGS_PAGES.map(([id, label, detail]) => ({ id, label, detail })),
  { id: 'budget', label: PAGE_TITLES.budget, detail: 'Check housing costs, care and large purchases that apply to you.' },
];

// Store only the IDs the user has checked, separate from simulation inputs.
export function setupKey(scenarioId, mode) {
  return scenarioId == null ? null : 'retirement-setup-v1:' + JSON.stringify([scenarioId, mode]);
}

export function readChecks(raw) {
  const values = JSON.parse(raw ?? '[]');
  return steps.map(step => step.id).filter(id => Array.isArray(values) && values.includes(id));
}

// Transfer the checklist only when the draft itself becomes a new saved plan.
// Loading an existing plan, resetting, importing or switching households starts
// a different checklist.
export function savingDraft(previous, scenarioId, mode, draftKey) {
  return previous?.scenarioId === null && scenarioId != null && previous.mode === mode &&
    previous.draftKey === draftKey && previous.savedIds != null && !previous.savedIds.includes(scenarioId);
}

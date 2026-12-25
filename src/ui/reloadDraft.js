import { storedInputError } from '../finance/inputValidation.js';
import { normalizeInputs } from '../finance/engine.js';
import { hasSettingsChanges } from './saveState.js';

// Temporary only. Never write an unsaved draft into the named plan library.
const key='retirement-planner:tab-draft:v1:'+location.pathname;
export function writeDraft(draft) {
  try {
    if (draft) sessionStorage.setItem(key,JSON.stringify(draft));
    else sessionStorage.removeItem(key);
    return true;
  } catch {
    try {sessionStorage.removeItem(key);} catch { /* unavailable */ }
    return false;
  }
}

export function readDraft(active,baseline) {
  try {
    const raw=sessionStorage.getItem(key);
    if (!raw) return null;
    const draft=JSON.parse(raw);
    if (!draft.working || storedInputError(draft.working) || !draft.baseline || storedInputError(draft.baseline)
      || (draft.start && storedInputError(draft.start))) return null;
    // Compare both copies using the current representation of older saved inputs.
    for (const field of ['working','baseline','start']) {
      if (draft[field]) draft[field]=normalizeInputs(draft[field]);
    }
    if (draft.id!=null && (draft.id!==active?.id || hasSettingsChanges(draft.baseline,baseline))) return null;
    return draft;
  } catch {return null;}
}

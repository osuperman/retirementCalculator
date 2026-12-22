// Compare every saved field, including disabled options and nested histories.
export function hasSettingsChanges(current, baseline) {
  if (Object.is(current,baseline)) return false;
  if (current === null || baseline === null || typeof current !== 'object' || typeof baseline !== 'object') return true;
  if (Array.isArray(current)!==Array.isArray(baseline)) return true;
  const left = current && typeof current === 'object' ? current : {};
  const right = baseline && typeof baseline === 'object' ? baseline : {};
  return [...new Set([...Object.keys(left), ...Object.keys(right)])]
    .some(key => hasSettingsChanges(left[key], right[key]));
}

// Keep the previous public name for consumers of the planner helpers.
export const hasNumericChanges = hasSettingsChanges;

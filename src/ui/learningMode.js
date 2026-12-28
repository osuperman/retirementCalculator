const key = 'retirement-planner-view-v1';
export function readView(storage) {
  try {
    const mode = (storage ?? window.localStorage).getItem(key);
    return ['beginner','advanced'].includes(mode) ? mode : null;
  } catch { return null; }
}

export function rememberView(mode, storage) {
  try {
    (storage ?? window.localStorage).setItem(key,mode);
    return true;
  } catch { return false; }
}

export function focusTopic(tab,settingsPage,yearTab) {
  if (tab==='years') return {summary:'cash',accounts:'savings',taxes:'tax'}[yearTab];
  if (tab==='settings') return {income:'social',spending:'cash',taxes:'tax'}[settingsPage];
  if (tab==='annual') return 'cash';
}

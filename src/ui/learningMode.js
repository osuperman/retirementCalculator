import { NAV_GROUPS, PAGE_TITLES } from './navigation.js';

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

const core = ['settings','accounts','lifestyle','budget','plan','years','decisions','annual'];
export const coreMenu = [
  ['Set up your plan',core.slice(0,4).map(tab=>[tab,PAGE_TITLES[tab]])],
  ['Review your plan',core.slice(4).map(tab=>[tab,PAGE_TITLES[tab]])],
];
export const extraMenu = NAV_GROUPS.map(([group,items])=>[group,items.filter(([tab])=>!core.includes(tab))])
  .filter(([,items])=>items.length);
export const isExtra = tab=>!core.includes(tab);

export function focusTopic(tab,settingsPage,yearTab) {
  if (tab==='years') return {summary:'cash',accounts:'savings',taxes:'tax'}[yearTab];
  if (tab==='settings') return {income:'social',spending:'cash',taxes:'tax'}[settingsPage];
  if (tab==='annual') return 'cash';
}

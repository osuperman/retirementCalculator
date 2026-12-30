import { useSyncExternalStore } from 'react';

const laptop = typeof window === 'undefined' ? null : window.matchMedia(
  'screen and (min-width:1200px) and (min-height:600px) and (max-height:1000px)'
);

function subscribe(listener) {
  laptop?.addEventListener('change', listener);
  return () => laptop?.removeEventListener('change', listener);
}

const matches = () => laptop?.matches ?? false;

const phone = typeof window === 'undefined' ? null : window.matchMedia('screen and (max-width:760px)');
function subscribePhone(listener) {
  phone?.addEventListener('change', listener);
  return () => phone?.removeEventListener('change', listener);
}
export function usePhoneLayout() {
  return useSyncExternalStore(subscribePhone, () => phone?.matches ?? false);
}

export function compactLayout(matchesScreen, reading) {
  return matchesScreen && reading.size === 'standard' && !reading.space;
}

export function useCompactLayout(reading) {
  return compactLayout(useSyncExternalStore(subscribe, matches), reading);
}

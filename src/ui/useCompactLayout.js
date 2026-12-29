import { useSyncExternalStore } from 'react';

const laptop = typeof window === 'undefined' ? null : window.matchMedia(
  'screen and (min-width:1200px) and (min-height:600px) and (max-height:1000px)'
);

function subscribe(listener) {
  laptop?.addEventListener('change', listener);
  return () => laptop?.removeEventListener('change', listener);
}

const matches = () => laptop?.matches ?? false;

export function compactLayout(matchesScreen, reading) {
  return matchesScreen && reading.size === 'standard' && !reading.space;
}

export function useCompactLayout(reading) {
  return compactLayout(useSyncExternalStore(subscribe, matches), reading);
}

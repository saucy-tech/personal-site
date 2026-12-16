import { useSyncExternalStore } from 'react';

import type { AppearanceMode } from '@/utils/theme';

function readAppearance(): AppearanceMode {
  return document.documentElement.getAttribute('data-appearance') === 'light' ? 'light' : 'dark';
}

function subscribe(onChange: () => void) {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-appearance'] });
  return () => obs.disconnect();
}

function getServerSnapshot(): AppearanceMode {
  return 'dark';
}

/**
 * Current light/dark appearance. The source of truth is `data-appearance` on <html>,
 * so every control using this stays in sync without shared React state. Change it
 * with `applyAppearance` from `@/utils/theme`.
 */
export function useAppearance(): AppearanceMode {
  return useSyncExternalStore(subscribe, readAppearance, getServerSnapshot);
}

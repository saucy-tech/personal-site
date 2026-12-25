import { expect, type Page } from '@playwright/test';

import {
  APPEARANCE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  type AppearanceMode,
  type SiteColorMode,
} from '../src/utils/theme';

export const ROUTES = [
  '/',
  '/portfolio',
  '/notes',
  '/resume',
  '/about',
  '/blog',
  '/blog/2026-03-04-for-god-so-loved',
  '/support',
  '/bitcoin',
  '/daily-word',
  '/links',
  '/privacy',
  '/oura-health/privacy',
];

export const PALETTES: { theme: SiteColorMode; appearance: AppearanceMode }[] = [
  { theme: 'orange', appearance: 'dark' },
  { theme: 'orange', appearance: 'light' },
  { theme: 'green', appearance: 'dark' },
  { theme: 'green', appearance: 'light' },
];

/**
 * Opens a route and waits for its content. The server streams src/app/loading.tsx
 * first and React swaps the page in later, sometimes after the network is idle, so
 * without the heading check a test can end up inspecting the spinner.
 *
 * The tip jar stays off the network: a fixed BTC quote, and no invoice can be created.
 */
export async function openRoute(page: Page, route: string) {
  await page.route('**/api/btcusd', (request) => request.fulfill({ json: { usd: 100_000 } }));
  await page.route('**/api/invoice**', (request) => request.abort());
  const response = await page.goto(route, { waitUntil: 'networkidle' });
  expect(response?.status()).toBe(200);
  await expect(page.locator('main h1')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** Stores a palette the way the toggles do, so the layout's boot script applies it on load. */
export async function storePalette(page: Page, theme: SiteColorMode, appearance: AppearanceMode) {
  await page.addInitScript(
    (entries) => entries.forEach(([key, value]) => localStorage.setItem(key, value)),
    [
      [THEME_STORAGE_KEY, theme],
      [APPEARANCE_STORAGE_KEY, appearance],
    ] as [string, string][]
  );
}

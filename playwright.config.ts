import { defineConfig, devices } from '@playwright/test';

// Run `pnpm build` first, then `pnpm test:e2e`. The suite starts its own production
// server, on a port nothing else here uses. Set PLAYWRIGHT_BASE_URL to test a server
// that is already running instead.
const port = 3105;
const externalServer = process.env.PLAYWRIGHT_BASE_URL;
const baseURL = externalServer ?? `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: 'e2e',
  // Not *.test.ts or *.spec.ts: Jest would pick those up.
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL,
    // The installed, self-updating Chrome with its sandbox on. Playwright's own
    // Chromium is a pinned build that ships without the sandbox (see PR #363), so
    // nothing here downloads it. PLAYWRIGHT_CHANNEL=msedge uses Edge instead.
    channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome',
    launchOptions: { chromiumSandbox: true },
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
  webServer: externalServer
    ? undefined
    : {
        command: `pnpm start --hostname 127.0.0.1 --port ${port}`,
        url: baseURL,
        // Never silently test another checkout's server.
        reuseExistingServer: false,
        timeout: 60_000,
      },
});

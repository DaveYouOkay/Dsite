import { defineConfig } from '@playwright/test';

/**
 * Mobile layout + accessibility checks against the built site (run `pnpm build` first).
 * Every project emulates a phone (`isMobile`), so a page that is too wide makes the browser widen
 * its layout viewport, which is exactly what the tests look for.
 */
const phone = (width: number, height: number) => ({
  browserName: 'chromium' as const,
  viewport: { width, height },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});

const port = 4329;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0, // static pages and faked data: a failure is real, a retry only slows it down
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: process.env.CI ? 'retain-on-failure' : 'off',
    screenshot: 'only-on-failure',
  },
  // The first breakpoint is sm (640px): every phone from 320 to 639px gets the same layout, and
  // 320 is the tightest, so one portrait width covers them. Landscape 844 covers the md layout
  // (desktop nav) and the status page's wide branch. axe runs once: it doesn't depend on width.
  projects: [
    { name: 'phone-320', use: phone(320, 568) },
    { name: 'landscape-844', use: phone(844, 390), testIgnore: /a11y\.spec/ },
  ],
  webServer: {
    command: `node e2e/serve.mjs ${port}`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: !process.env.CI,
  },
});

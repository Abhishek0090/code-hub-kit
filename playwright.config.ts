import { defineConfig } from "@playwright/test";

/**
 * Browser tests. Run them with `npm run e2e`, which builds the app, starts it with a throwaway MongoDB and a clean
 * environment, and sets E2E_BASE_URL. To test a site that is already running, set E2E_BASE_URL yourself (the tests that need
 * accounts are skipped unless E2E_AUTH=1, because they create users and need the test limits from scripts/e2e.ts).
 *
 * Browser: the bundled Chromium (`npx playwright install chromium`), or an installed one with E2E_BROWSER_CHANNEL=msedge
 * (or chrome).
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3457";

export default defineConfig({
  testDir: "e2e",
  // The accounts tests share one server and its limits, so keep to one worker.
  workers: 1,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    channel: process.env.E2E_BROWSER_CHANNEL || undefined,
    trace: "retain-on-failure",
  },
});

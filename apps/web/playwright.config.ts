import process from "node:process";

import { defineConfig } from "@playwright/test";

/** A browser that is already on the machine, for where none can be downloaded. */
const executablePath = process.env["BROWSER_TEST_EXECUTABLE"];

// `pnpm test:browser` runs these against the site the last `pnpm build` exported. The
// site is served by `tests/browser/site.ts`, on a port of its own for each worker.
export default defineConfig({
  testDir: "tests/browser",
  outputDir: "test-results",
  fullyParallel: true,
  forbidOnly: true,
  // A test that passes only the second time has found something.
  retries: 0,
  reporter: "list",
  use: {
    browserName: "chromium",
    viewport: { width: 390, height: 844 },
    launchOptions: executablePath === undefined ? {} : { executablePath },
  },
});

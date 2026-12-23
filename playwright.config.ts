import { defineConfig, devices } from "@playwright/test";

const PORT = 4323;
const isCI = Boolean(process.env["CI"]);

/** Getestet wird unter demselben Unterordner, in dem die Demo später läuft. */
const SITE_URL = process.env["SITE_URL"] ?? "https://wm87.github.io/onepager-hair-design/";
const baseURL = new URL(new URL(SITE_URL).pathname, `http://localhost:${PORT}`).href;

/**
 * Getestet wird immer der Produktions-Build, denn nur dort sind CSP und optimierte Bilder aktiv.
 * Lokal läuft das installierte Chrome; in der CI das von Playwright bereitgestellte Chromium.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    ...(isCI ? {} : { channel: "chrome" }),
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], ...(isCI ? {} : { channel: "chrome" }) },
    },
    {
      name: "tablet",
      testMatch: "seiten.spec.ts",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 768, height: 1024 },
        ...(isCI ? {} : { channel: "chrome" }),
      },
    },
    { name: "mobil", use: { ...devices["Pixel 7"], ...(isCI ? {} : { channel: "chrome" }) } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT}`,
    url: baseURL,
    env: { SITE_URL },
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
});

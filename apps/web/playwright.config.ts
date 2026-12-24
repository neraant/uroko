import { defineConfig, devices } from "@playwright/test";

const PORT = 3107;
const baseURL = `http://localhost:${PORT}`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
  webServer: {
    command: "node --experimental-strip-types e2e/start-server.ts",
    url: `${baseURL}/sign-in`,
    timeout: 180_000,
    env: {
      PORT: String(PORT),
      BETTER_AUTH_URL: baseURL,
      BETTER_AUTH_SECRET: "e2e-only-secret-that-protects-nothing",
      AUTH_RATE_LIMIT: "off",
      EXTERNAL_SERVICES: "dev",
      DEV_DATA_DIR: ".data/e2e",
    },
  },
});

import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    trace: "retain-on-failure",
    baseURL: "http://127.0.0.1:4173",
  },
  projects: [
    { name: "h5-mobile", testMatch: /h5\.spec\.ts/, use: { ...devices["Pixel 5"] } },
    { name: "h5-desktop", testMatch: /h5\.spec\.ts/, use: { ...devices["Desktop Chrome"] } },
    { name: "react-desktop", testMatch: /react\.spec\.ts/, use: { ...devices["Desktop Chrome"], baseURL: "http://127.0.0.1:4174" } },
  ],
  webServer: [
    { command: "pnpm run dev:h5 --host 127.0.0.1 --port 4173", url: "http://127.0.0.1:4173", reuseExistingServer: !process.env.CI, timeout: 120_000 },
    { command: "pnpm run dev:react --host 127.0.0.1 --port 4174", url: "http://127.0.0.1:4174", reuseExistingServer: !process.env.CI, timeout: 120_000 },
  ],
});

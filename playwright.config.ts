import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 30000,
  expect: { timeout: 4000 },
  workers: 3,
  outputDir: ".engineering/evidence/results",
  use: {
    baseURL: "http://127.0.0.1:4191",
    viewport: { width: 1440, height: 900 },
    actionTimeout: 5000,
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4191 --strictPort",
    url: "http://127.0.0.1:4191",
    reuseExistingServer: true,
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" } },
    { name: "firefox", use: { browserName: "firefox" } },
  ],
});

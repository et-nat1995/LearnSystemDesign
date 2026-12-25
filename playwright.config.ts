import { defineConfig, devices } from "@playwright/test";

const url = "http://localhost:4317";

export default defineConfig({
  testDir: "e2e",
  // A leftover test.only would skip the other tests and still pass.
  forbidOnly: !!process.env.CI,
  use: { ...devices["Desktop Chrome"], baseURL: url, trace: "retain-on-failure" },
  webServer: { command: "npx vite --port 4317 --strictPort", url },
});

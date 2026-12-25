import { defineConfig, devices } from "@playwright/test";

const url = "http://localhost:4317";

export default defineConfig({
  testDir: "e2e",
  use: { ...devices["Desktop Chrome"], baseURL: url },
  webServer: { command: "npx vite --port 4317 --strictPort", url },
});

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Relative addresses, so that the built app also works from a subfolder of a website.
  base: "./",
  plugins: [react()],
  test: { include: ["src/**/*.test.ts"] },
});

import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "tests/unit/**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", "tests/e2e/**", ".next/**"],
    coverage: {
      include: ["src/features/*/domain/**"],
      thresholds: { lines: 90, functions: 90, statements: 90, branches: 90 },
    },
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});

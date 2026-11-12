import path from "node:path";
import { defineConfig } from "vitest/config";

process.env.TZ = "UTC";
process.env.NODE_ENV = "test";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // src/index.ts only boots the server and handles signals; the Docker run checks it (see README).
      exclude: ["src/index.ts"],
      reporter: ["text", "text-summary"],
      thresholds: { lines: 95, functions: 95, statements: 95, branches: 90 },
    },
  },
});

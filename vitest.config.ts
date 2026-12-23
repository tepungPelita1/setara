import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": `${import.meta.dirname}/src`,
      // `server-only` throws outside a React Server build; tests run the server code directly.
      "server-only": `${import.meta.dirname}/src/lib/__tests__/server-only.ts`,
    },
  },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});

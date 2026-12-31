import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: "./test/database.setup.ts",
    // Usan una base real y corren muchos a la vez: con los 5 segundos de siempre, alguno no llega.
    testTimeout: 15_000,
    env: {
      BETTER_AUTH_SECRET: "clave-solo-para-los-tests-0123456789",
      CRON_SECRET: "clave-de-las-tareas",
    },
  },
});

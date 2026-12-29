import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: "./test/database.setup.ts",
    env: {
      BETTER_AUTH_SECRET: "clave-solo-para-los-tests-0123456789",
      CRON_SECRET: "clave-de-las-tareas",
    },
  },
});

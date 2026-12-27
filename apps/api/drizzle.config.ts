import { defineConfig } from "drizzle-kit";
import { readEnv } from "./src/shared/config/env.js";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/modules/**/*.schema.ts",
  out: "./migrations",
  dbCredentials: { url: readEnv().DATABASE_URL },
});

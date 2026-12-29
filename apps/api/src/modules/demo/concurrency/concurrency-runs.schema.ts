import { index, integer, pgTable, timestamp } from "drizzle-orm/pg-core";

/** Cada vez que alguien lanzó la prueba. Su número elige una semana que ninguna otra usa. */
export const concurrencyRuns = pgTable(
  "concurrency_runs",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("concurrency_runs_created_at_index").on(table.createdAt)],
);

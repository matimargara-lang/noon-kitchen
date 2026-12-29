import { sql } from "drizzle-orm";
import { check, integer, pgTable } from "drizzle-orm/pg-core";

/** Reparto del stock entre la web y el mostrador. Una sola fila, que carga una migración. */
export const stockSettings = pgTable(
  "stock_settings",
  {
    id: integer("id").primaryKey().default(1),
    counterPercent: integer("counter_percent").notNull(),
  },
  (table) => [
    check("stock_settings_single_row_check", sql`${table.id} = 1`),
    check("stock_settings_percent_check", sql`${table.counterPercent} between 0 and 100`),
  ],
);

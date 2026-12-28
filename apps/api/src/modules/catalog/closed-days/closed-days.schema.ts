import { date, pgTable, text } from "drizzle-orm/pg-core";

/** Días en que el local no abre. La fecha es la clave: un día está cerrado o no lo está. */
export const closedDays = pgTable("closed_days", {
  date: date("date").primaryKey(),
  reason: text("reason").notNull(),
});

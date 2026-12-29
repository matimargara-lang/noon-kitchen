import { DEMO_ROLES } from "@noon-kitchen/contracts";
import { index, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** Las cuentas de cada visitante, una por rol: al volver a un rol, encuentra lo que hizo. */
export const demoAccounts = pgTable(
  "demo_accounts",
  {
    visitorId: uuid("visitor_id").notNull(),
    role: text("role", { enum: DEMO_ROLES }).notNull(),
    /** La clave foránea está en la migración: `users` es de otro módulo. */
    userId: uuid("user_id").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.visitorId, table.role] }),
    index("demo_accounts_created_at_index").on(table.createdAt),
  ],
);

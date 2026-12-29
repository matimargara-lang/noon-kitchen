import { numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Lo que un proveedor real guardaría en su propio sistema. Solo la usan los archivos de esta
 * carpeta: para el resto de la aplicación, el proveedor simulado es tan ajeno como Mercado Pago.
 */
export const simulatedCharges = pgTable("simulated_charges", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Id del pago, sin clave foránea: un proveedor no conoce nuestras tablas. */
  reference: uuid("reference").notNull().unique(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  returnUrl: text("return_url").notNull(),
  status: text("status", { enum: ["pending", "approved", "rejected"] })
    .notNull()
    .default("pending"),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  refundedAt: timestamp("refunded_at", { withTimezone: true }),
});

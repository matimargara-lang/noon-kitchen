import { boolean, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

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
  /** Para probar qué pasa si el proveedor no puede devolver, por ejemplo por falta de saldo. */
  rejectsNextRefund: boolean("rejects_next_refund").notNull().default(false),
});

/** Lo que se devolvió de cada cobro, entero o por partes. */
export const simulatedRefunds = pgTable("simulated_refunds", {
  /** Id del reembolso para quien lo pide. Es la clave: con el mismo no se devuelve dos veces. */
  reference: uuid("reference").primaryKey(),
  chargeId: uuid("charge_id")
    .notNull()
    .references(() => simulatedCharges.id),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
});

import { sql } from "drizzle-orm";
import {
  check,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Cada intento de pagar una compra. `purchaseId` apunta a `purchases`, que es de otro módulo:
 * la migración crea esa clave foránea a mano, para no importar sus tablas.
 */
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    purchaseId: uuid("purchase_id").notNull(),
    provider: text("provider", { enum: ["simulated", "mercado_pago"] })
      .notNull()
      .default("simulated"),
    status: text("status", { enum: ["pending", "approved", "rejected"] })
      .notNull()
      .default("pending"),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    /** Vacío si se cortó antes de que el proveedor preparara el cobro. */
    checkoutUrl: text("checkout_url"),
    /** Id del proveedor. Es único: un mismo cobro no puede pagar dos compras. */
    externalId: text("external_id").unique(),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    index("payments_purchase_id_index").on(table.purchaseId),
    // Un solo intento abierto por compra: con dos pestañas se paga el mismo, y no dos veces.
    uniqueIndex("payments_one_pending_index")
      .on(table.purchaseId)
      .where(sql`${table.status} = 'pending'`),
  ],
);

/** Plata que se devuelve. Se anota antes de pedirla: si algo se corta, queda pendiente y se retoma. */
export const refunds = pgTable(
  "refunds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => payments.id),
    /**
     * Vacío si se devuelve el pago entero. Apunta a `orders`, que es de otro módulo: su clave
     * foránea también se crea a mano, igual que la de `orderLineId`.
     */
    orderId: uuid("order_id"),
    /** Si se devuelve un solo plato, o la diferencia por cambiarlo. Único: se devuelve una vez. */
    orderLineId: uuid("order_line_id").unique(),
    status: text("status", { enum: ["pending", "done", "failed"] })
      .notNull()
      .default("pending"),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  },
  (table) => [
    index("refunds_payment_id_index").on(table.paymentId),
    uniqueIndex("refunds_one_whole_payment_index")
      .on(table.paymentId)
      .where(sql`${table.orderId} is null`),
    index("refunds_order_id_index").on(table.orderId),
    // Un pedido se cancela una sola vez, aunque antes se le haya devuelto algún plato.
    uniqueIndex("refunds_one_cancellation_index")
      .on(table.orderId)
      .where(sql`${table.orderLineId} is null`),
    check("refunds_line_check", sql`${table.orderLineId} is null or ${table.orderId} is not null`),
  ],
);

import { ORDER_STATUSES } from "@noon-kitchen/contracts";
import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { shopTime } from "../shop-time-column.js";

/**
 * Lo que un cliente paga de una vez. `userId` apunta a `users`, que es de otro módulo:
 * la migración crea esa clave foránea a mano, para no importar sus tablas.
 */
export const purchases = pgTable(
  "purchases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    status: text("status", { enum: ["pending_payment", "paid", "expired"] })
      .notNull()
      .default("pending_payment"),
    total: numeric("total", { precision: 12, scale: 2 }).notNull(),
    /** Hasta cuándo se guardan las viandas y los turnos sin pagar (RN-29). */
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("purchases_user_id_index").on(table.userId)],
);

/** Las viandas de una compra para un día y un turno. */
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    purchaseId: uuid("purchase_id")
      .notNull()
      .references(() => purchases.id),
    date: date("date").notNull(),
    pickupTime: shopTime("pickup_time").notNull(),
    status: text("status", { enum: ORDER_STATUSES }).notNull().default("pending_payment"),
    /** Con qué se retira (RN-13). Se da al confirmar. */
    pickupCode: text("pickup_code").unique(),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    /** Cuándo se le recordó el turno por email (RF-60). Vacío, si todavía no hizo falta. */
    remindedAt: timestamp("reminded_at", { withTimezone: true }),
  },
  (table) => [
    index("orders_purchase_id_index").on(table.purchaseId),
    index("orders_date_index").on(table.date),
    check(
      "orders_delivered_check",
      sql`(${table.status} = 'delivered') = (${table.deliveredAt} is not null)`,
    ),
  ],
);

/**
 * Cada plato de un pedido, con el precio que tenía al comprarlo (RN-33). `dailyDishId` apunta
 * a `daily_dishes`, del catálogo: su clave foránea también se crea a mano en la migración.
 */
export const orderLines = pgTable(
  "order_lines",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id),
    dailyDishId: uuid("daily_dish_id").notNull(),
    quantity: integer("quantity").notNull(),
    unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
    /** Solo las activas se preparan, se entregan y cuentan en el total. Las demás quedan de historia. */
    status: text("status", { enum: ["active", "replaced", "refunded"] })
      .notNull()
      .default("active"),
    /** Cuándo se le avisó al cliente que el plato falta (RF-61). */
    notifiedAt: timestamp("notified_at", { withTimezone: true }),
  },
  (table) => [
    index("order_lines_order_id_index").on(table.orderId),
    index("order_lines_daily_dish_id_index").on(table.dailyDishId),
    check("order_lines_quantity_check", sql`${table.quantity} > 0`),
  ],
);

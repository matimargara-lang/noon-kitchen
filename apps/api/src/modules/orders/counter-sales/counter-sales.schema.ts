import { PAYMENT_METHODS } from "@noon-kitchen/contracts";
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Una venta de mostrador. El id lo elige quien vende (D-59). `userId` apunta a `users`, de otro
 * módulo: la migración crea esa clave foránea a mano.
 */
export const counterSales = pgTable("counter_sales", {
  id: uuid("id").primaryKey(),
  /** Quién la registró. */
  userId: uuid("user_id").notNull(),
  paymentMethod: text("payment_method", { enum: PAYMENT_METHODS }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});

/** Cada plato de una venta, con el precio de ese momento. `dailyDishId` es del catálogo. */
export const counterSaleLines = pgTable(
  "counter_sale_lines",
  {
    saleId: uuid("sale_id")
      .notNull()
      .references(() => counterSales.id),
    dailyDishId: uuid("daily_dish_id").notNull(),
    quantity: integer("quantity").notNull(),
    unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.saleId, table.dailyDishId] }),
    index("counter_sale_lines_daily_dish_id_index").on(table.dailyDishId),
    check("counter_sale_lines_quantity_check", sql`${table.quantity} > 0`),
  ],
);

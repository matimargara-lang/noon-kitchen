import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { dishes } from "../dishes/dishes.schema.js";

/** Menú de una semana, identificado por su lunes. Sin fecha de publicación, es un borrador. */
export const weeklyMenus = pgTable("weekly_menus", {
  id: uuid("id").primaryKey().defaultRandom(),
  monday: date("monday").notNull().unique(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
});

/** Plato ofrecido en un día, con el precio y el stock de ese día. */
export const dailyDishes = pgTable(
  "daily_dishes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    menuId: uuid("menu_id")
      .notNull()
      .references(() => weeklyMenus.id),
    dishId: uuid("dish_id")
      .notNull()
      .references(() => dishes.id),
    date: date("date").notNull(),
    price: numeric("price", { precision: 10, scale: 2 }).notNull(),
    stock: integer("stock").notNull(),
    /** `false` si el local avisó que ese día no lo puede preparar: ya no se ofrece (RF-34). */
    isAvailable: boolean("is_available").notNull().default(true),
  },
  (table) => [
    unique("daily_dishes_date_dish_unique").on(table.date, table.dishId),
    index("daily_dishes_menu_id_index").on(table.menuId),
    check("daily_dishes_price_check", sql`${table.price} > 0`),
    check("daily_dishes_stock_check", sql`${table.stock} >= 0`),
  ],
);

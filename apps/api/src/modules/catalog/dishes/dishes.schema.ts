import { boolean, index, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** Platos que ofrece el local. No se borran: se dan de baja, para no perder los pedidos viejos. */
export const dishes = pgTable("dishes", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Etiquetas disponibles. Las carga una migración. */
export const tags = pgTable("tags", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  type: text("type", { enum: ["allergen", "diet"] }).notNull(),
});

/** Qué etiquetas tiene cada plato. Un plato sin alérgenos acá es uno que declaró no contenerlos. */
export const dishTags = pgTable(
  "dish_tags",
  {
    dishId: uuid("dish_id")
      .notNull()
      .references(() => dishes.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id),
  },
  (table) => [
    primaryKey({ columns: [table.dishId, table.tagId] }),
    index("dish_tags_tag_id_index").on(table.tagId),
  ],
);

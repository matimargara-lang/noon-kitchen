import {
  boolean,
  customType,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/** Contenido de un archivo. Drizzle no trae este tipo de PostgreSQL. */
const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

/** Platos que ofrece el local. No se borran: se dan de baja, para no perder los pedidos viejos. */
export const dishes = pgTable("dishes", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Foto de cada plato, en JPEG. Va en una tabla aparte para que leer los platos no traiga
 * las fotos. Al cambiarla se crea otra fila: el id nuevo es una dirección nueva.
 */
export const dishPhotos = pgTable("dish_photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  dishId: uuid("dish_id")
    .notNull()
    .unique()
    .references(() => dishes.id, { onDelete: "cascade" }),
  content: bytea("content").notNull(),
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

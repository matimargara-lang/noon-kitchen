import { bigint, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";

/**
 * Cuántas veces se llamó hace poco a cada ruta de sesión desde una misma dirección (D-51). Las
 * columnas son las que pide Better Auth, que también borra las filas viejas.
 */
export const rateLimits = pgTable("rate_limits", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Dirección de internet y ruta: `203.0.113.7|/sign-in/email`. */
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  /** En milisegundos, como `Date.now()`. */
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

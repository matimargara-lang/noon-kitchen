import { sql } from "drizzle-orm";
import type { Database } from "../../../shared/database/index.js";

/** Las carga una migración y no los visitantes: si se vaciaran, nadie las volvería a cargar. */
const KEPT_TABLES = ["pickup_settings", "stock_settings", "tags"];

/**
 * Vacía todas las tablas menos esas. Las busca en la base en lugar de nombrarlas: así, una tabla
 * nueva también se vacía y no queda guardado nada de un visitante porque alguien se olvidó (RNF-08).
 */
export async function clearTables(database: Database): Promise<void> {
  const { rows } = await database.execute<{ name: string }>(
    sql`select tablename as name from pg_tables where schemaname = 'public'`,
  );
  const names = rows.map(({ name }) => name).filter((name) => !KEPT_TABLES.includes(name));
  const tables = sql.join(
    names.map((name) => sql.identifier(name)),
    sql`, `,
  );
  // Todas en una sola orden: una por una, las claves foráneas no dejarían. Los números vuelven a 1.
  await database.execute(sql`truncate table ${tables} restart identity`);
}

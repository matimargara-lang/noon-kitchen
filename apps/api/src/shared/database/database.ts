import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

/** Token para pedirle a NestJS la conexión: `@Inject(DATABASE)`. */
export const DATABASE = Symbol("DATABASE");

/** Conexión compartida. Cada módulo la usa solo para leer y escribir sus propias tablas. */
export type Database = NodePgDatabase & { $client: Pool };

/** Para leer adentro o afuera de una transacción. */
export type DatabaseReader = Pick<Database, "select">;

/** Lo que se puede hacer adentro de una transacción. */
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

const CONNECTION_TIMEOUT_MS = 5_000;

/** Abre un grupo de conexiones que se reutilizan entre pedidos. */
export function createDatabase(url: string): Database {
  const pool = new Pool({
    connectionString: url,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
  });
  // Sin esto, si la base corta una conexión que no se está usando, se cae toda la aplicación.
  pool.on("error", (error) => {
    console.error("Se perdió una conexión con la base:", error.message);
  });
  // Vercel duerme la función entre pedidos: antes de eso cierra las conexiones sin usar. Afuera de Vercel no hace nada.
  attachDatabasePool(pool);
  return drizzle(pool);
}

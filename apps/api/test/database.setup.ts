import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDatabase } from "../src/shared/database/database.js";

/**
 * Levanta un PostgreSQL con una base que ya tiene las tablas, y lo borra al terminar. Cada archivo
 * de tests trabaja sobre su propia copia. Nunca usa la base de desarrollo.
 */
export default async function setup(): Promise<() => Promise<void>> {
  const container = await new PostgreSqlContainer("postgres:17").start();
  process.env.DATABASE_URL = container.getConnectionUri();

  const database = createDatabase(process.env.DATABASE_URL);
  await migrate(database, { migrationsFolder: "migrations" });
  await database.$client.end();

  return async () => {
    await container.stop();
  };
}

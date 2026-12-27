import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDatabase } from "../src/shared/database/database.js";

/** Levanta una base con las tablas del proyecto y la borra al terminar. Nunca usa la de desarrollo. */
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

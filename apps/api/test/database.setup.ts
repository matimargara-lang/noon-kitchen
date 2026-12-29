import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDatabase } from "../src/shared/database/database.js";
import { TEMPLATE_DATABASE } from "./copy-database.js";

/**
 * Levanta un PostgreSQL con las tablas del proyecto y lo borra al terminar. Nunca usa la base de
 * desarrollo. Deja además una plantilla, de la que cada archivo de tests saca su propia copia.
 */
export default async function setup(): Promise<() => Promise<void>> {
  const container = await new PostgreSqlContainer("postgres:17")
    // Sin esperar al disco: si se corta la luz se pierde la base, que igual se borra al terminar.
    .withCommand(["postgres", "-c", "fsync=off"])
    .start();
  process.env.DATABASE_URL = container.getConnectionUri();

  const database = createDatabase(process.env.DATABASE_URL);
  await migrate(database, { migrationsFolder: "migrations" });
  await database.$client.end();

  const server = createDatabase(new URL("/postgres", process.env.DATABASE_URL).href);
  await server.execute(
    sql`create database ${sql.identifier(TEMPLATE_DATABASE)} template ${sql.identifier(container.getDatabase())}`,
  );
  await server.$client.end();

  return async () => {
    await container.stop();
  };
}

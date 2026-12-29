import { sql } from "drizzle-orm";
import { readEnv } from "../src/shared/config/env.js";
import { createDatabase } from "../src/shared/database/index.js";

/** Tiene las tablas y ningún dato. No se conecta nadie: PostgreSQL no copia una base en uso. */
export const TEMPLATE_DATABASE = "plantilla";

/** Crea una base con las tablas del proyecto, llamada `name`, y devuelve su dirección. */
export async function copyDatabase(name: string): Promise<string> {
  const url = readEnv().DATABASE_URL;
  const server = createDatabase(new URL("/postgres", url).href);
  await server.execute(
    sql`create database ${sql.identifier(name)} template ${sql.identifier(TEMPLATE_DATABASE)}`,
  );
  await server.$client.end();
  return new URL(`/${name}`, url).href;
}

import { PostgreSqlContainer } from "@testcontainers/postgresql";

/** Levanta una base vacía para los tests y la borra al terminar. Nunca usa la de desarrollo. */
export default async function setup(): Promise<() => Promise<void>> {
  const container = await new PostgreSqlContainer("postgres:17").start();
  process.env.DATABASE_URL = container.getConnectionUri();
  return async () => {
    await container.stop();
  };
}

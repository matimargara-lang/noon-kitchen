import { parseArgs } from "node:util";
import { newAccountSchema } from "@noon-kitchen/contracts";
import { readEnv } from "../../../shared/config/env.js";
import { createDatabase } from "../../../shared/database/index.js";
import { createAdmin, EmailTakenError } from "./create-admin.js";
import { readHiddenLines } from "./read-hidden-lines.js";

const USAGE = 'Uso: pnpm admin:create --email martin@ejemplo.com --name "Martín Sosa"';

async function run(): Promise<string | null> {
  const { values } = parseArgs({
    options: { email: { type: "string" }, name: { type: "string" } },
  });
  if (!values.email || !values.name) return USAGE;

  // La contraseña se pide aparte: como argumento quedaría guardada en el historial de la terminal.
  const [password, repeatedPassword] = await readHiddenLines([
    "Contraseña (no se ve al escribir): ",
    "Repetila: ",
  ]);
  if (password !== repeatedPassword) return "Las contraseñas no coinciden.";

  const account = newAccountSchema.safeParse({ ...values, password });
  if (!account.success) return account.error.issues.map((issue) => issue.message).join("\n");

  const database = createDatabase(readEnv().DATABASE_URL);
  try {
    await createAdmin(database, account.data);
  } catch (error: unknown) {
    if (error instanceof EmailTakenError) return error.message;
    throw error;
  } finally {
    await database.$client.end();
  }
  console.log(`Listo: ${account.data.email} es administrador.`);
  return null;
}

const problem = await run();
if (problem) {
  console.error(problem);
  process.exitCode = 1;
}

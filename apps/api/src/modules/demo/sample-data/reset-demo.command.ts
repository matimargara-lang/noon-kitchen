import "reflect-metadata";
import { createInterface } from "node:readline/promises";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../../../app.module.js";
import { readEnv } from "../../../shared/config/env.js";
import { DemoDataService } from "./demo-data.service.js";

const CONFIRMATION = "borrar";

async function run(): Promise<string | null> {
  const env = readEnv();
  if (!env.DEMO_MODE) return "Solo funciona con el modo demo prendido: DEMO_MODE=true en .env.";

  const { host, pathname } = new URL(env.DATABASE_URL);
  console.log(
    `Esto borra TODO lo que hay en ${host}${pathname}: cuentas (también la tuya), platos, menús y pedidos.`,
  );
  console.log(
    "Después carga los datos de ejemplo. Van a aparecer 3 reembolsos fallidos: son parte de ellos.",
  );
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await terminal.question(`Para seguir, escribí «${CONFIRMATION}»: `);
  terminal.close();
  if (answer.trim() !== CONFIRMATION) return "No se borró nada.";

  const app = await NestFactory.createApplicationContext(AppModule.register(env), {
    logger: ["error", "warn"],
  });
  try {
    await app.get(DemoDataService).reset(new Date());
  } finally {
    await app.close();
  }
  console.log("Listo: la demo quedó con los datos de ejemplo.");
  return null;
}

const problem = await run();
if (problem) {
  console.error(problem);
  process.exitCode = 1;
}

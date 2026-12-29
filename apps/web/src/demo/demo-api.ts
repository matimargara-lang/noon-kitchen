import {
  concurrencyResultSchema,
  type ConcurrencyResult,
  type DemoRole,
} from "@noon-kitchen/contracts";
import { sendAndRead, sendJson } from "../api/send-json.js";

/** Inicia sesión con ese rol, sin registrarse. */
export async function enterDemo(role: DemoRole): Promise<void> {
  await sendJson({
    method: "POST",
    path: "demo/session",
    body: { role },
    messages: { 429: "Entró mucha gente a la vez. Esperá un minuto y probá de nuevo." },
  });
}

/** Lanza las 20 compras simultáneas y devuelve cómo salió cada una. */
export async function runConcurrencyTest(): Promise<ConcurrencyResult> {
  return sendAndRead(
    {
      method: "POST",
      path: "demo/concurrency",
      messages: { 429: "Hubo muchas pruebas seguidas. Esperá un minuto y repetila." },
    },
    concurrencyResultSchema,
  );
}

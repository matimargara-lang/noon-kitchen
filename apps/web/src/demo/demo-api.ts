import {
  concurrencyResultSchema,
  demoEmailSchema,
  type ConcurrencyResult,
  type DemoEmail,
  type DemoRole,
} from "@noon-kitchen/contracts";
import { z } from "zod";
import { fetchJson } from "../api/fetch-json.js";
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

/** Los emails que recibió el visitante, primero el último. */
export async function fetchDemoEmails(signal?: AbortSignal): Promise<DemoEmail[]> {
  return fetchJson("demo/emails", z.array(demoEmailSchema), signal);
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

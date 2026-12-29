import type { DemoRole } from "@noon-kitchen/contracts";
import { sendJson } from "../api/send-json.js";

/** Inicia sesión con ese rol, sin registrarse. */
export async function enterDemo(role: DemoRole): Promise<void> {
  await sendJson({ method: "POST", path: "demo/session", body: { role } });
}

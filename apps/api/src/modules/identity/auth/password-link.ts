import { eq } from "drizzle-orm";
import type { Database } from "../../../shared/database/index.js";
import { verifications } from "../accounts/accounts.schema.js";

/** Dirección de la web donde se elige la contraseña. */
export function buildPasswordLink(webUrl: string, token: string): string {
  const link = new URL("/nueva-contrasena", webUrl);
  // Después del # el navegador no lo manda al servidor: el token no queda en los registros.
  link.hash = new URLSearchParams({ token }).toString();
  return link.href;
}

/** Anula los enlaces que esa persona todavía no usó. */
export async function revokePasswordLinks(database: Database, userId: string): Promise<void> {
  await database.delete(verifications).where(eq(verifications.value, userId));
}

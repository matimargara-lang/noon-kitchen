import { hashPassword } from "better-auth/crypto";
import type { credentials } from "./accounts.schema.js";

/** Una contraseña como la guarda Better Auth: proveedor «credential» y el id de la persona. */
export async function buildCredential(
  userId: string,
  password: string,
): Promise<typeof credentials.$inferInsert> {
  return {
    userId,
    accountId: userId,
    providerId: "credential",
    password: await hashPassword(password),
  };
}

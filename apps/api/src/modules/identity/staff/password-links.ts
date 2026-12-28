import { randomBytes } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { readEnv } from "../../../shared/config/env.js";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { verifications } from "../accounts/accounts.schema.js";
import { AUTH, type Auth } from "../auth/auth.js";

const TOKEN_BYTES = 32;

/** Enlaces para elegir una contraseña. Vencen y sirven una sola vez: los canjea Better Auth. */
@Injectable()
export class PasswordLinks {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(AUTH) private readonly auth: Auth,
  ) {}

  /** Crea un enlace nuevo y anula los anteriores de esa persona. */
  async create(userId: string, expiresAt: Date): Promise<string> {
    await this.revoke(userId);

    const token = randomBytes(TOKEN_BYTES).toString("base64url");
    const { internalAdapter } = await this.auth.$context;
    // Con este nombre lo busca Better Auth en /reset-password.
    await internalAdapter.createVerificationValue({
      identifier: `reset-password:${token}`,
      value: userId,
      expiresAt,
    });

    const link = new URL("/nueva-contrasena", readEnv().WEB_URL);
    // Después del # el navegador no lo manda al servidor: el token no queda en los registros.
    link.hash = new URLSearchParams({ token }).toString();
    return link.href;
  }

  /** Anula los enlaces que esa persona todavía no usó. */
  async revoke(userId: string): Promise<void> {
    await this.database.delete(verifications).where(eq(verifications.value, userId));
  }
}

import { randomBytes, randomUUID } from "node:crypto";
import type { Role } from "@noon-kitchen/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { and, eq, like, notLike, type SQL } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { AUTH, type Auth } from "../auth/auth.js";
import { credentials, users } from "./accounts.schema.js";
import { buildCredential } from "./credential.js";

/** `.example` no existe en internet: nadie puede registrar ni recibir un email de estos. */
const GUEST_EMAIL_DOMAIN = "@invitados.noonkitchen.example";
const PASSWORD_BYTES = 32;

/** Deja afuera a los invitados: no son personas del equipo. */
export function isNotGuest(): SQL {
  return notLike(users.email, `%${GUEST_EMAIL_DOMAIN}`);
}

/** Cuentas para entrar sin registrarse. Ninguna ruta de este módulo llega acá: las usa `demo`. */
@Injectable()
export class GuestAccounts {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(AUTH) private readonly auth: Auth,
  ) {}

  /** Crea una cuenta sin contraseña y devuelve su id. */
  async create(guest: { name: string; role: Role }): Promise<string> {
    const [user] = await this.database
      .insert(users)
      .values({ ...guest, email: `${randomUUID()}${GUEST_EMAIL_DOMAIN}` })
      .returning({ id: users.id });
    if (!user) throw new Error("La base no devolvió la cuenta creada.");
    return user.id;
  }

  /**
   * Inicia sesión y devuelve las cookies para la respuesta. Cada vez usa una contraseña nueva, al
   * azar, que nadie llega a conocer: así se entra por el mismo camino que cualquier cuenta.
   */
  async signIn(userId: string): Promise<string[]> {
    const [guest] = await this.database
      .select({ email: users.email })
      .from(users)
      // Solo invitados: por acá nunca se entra a la cuenta de una persona real.
      .where(and(eq(users.id, userId), like(users.email, `%${GUEST_EMAIL_DOMAIN}`)));
    if (!guest) throw new Error("Esa cuenta no es de un invitado.");

    const password = randomBytes(PASSWORD_BYTES).toString("base64url");
    const credential = await buildCredential(userId, password);
    await this.database.transaction(async (transaction) => {
      await transaction.delete(credentials).where(eq(credentials.userId, userId));
      await transaction.insert(credentials).values(credential);
    });

    const { headers } = await this.auth.api.signInEmail({
      body: { email: guest.email, password },
      returnHeaders: true,
    });
    return headers.getSetCookie();
  }
}

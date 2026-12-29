import type { NewAccount } from "@noon-kitchen/contracts";
import { hashPassword } from "better-auth/crypto";
import type { Database } from "../../../shared/database/index.js";
import { credentials, users } from "./accounts.schema.js";

/** Ya hay una cuenta con ese email. */
export class EmailTakenError extends Error {
  constructor(email: string) {
    super(`Ya existe una cuenta con el email ${email}.`);
    this.name = "EmailTakenError";
  }
}

/** Crea una cuenta de administrador. Solo la usa el comando `admin:create`: ninguna ruta de la API llega acá. */
export async function createAdmin(database: Database, account: NewAccount): Promise<void> {
  const password = await hashPassword(account.password);

  await database.transaction(async (transaction) => {
    const [user] = await transaction
      .insert(users)
      .values({ name: account.name, email: account.email, role: "admin" })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });
    if (!user) throw new EmailTakenError(account.email);

    // Así guarda Better Auth una cuenta con contraseña: proveedor «credential» y el id de la persona.
    await transaction
      .insert(credentials)
      .values({ userId: user.id, accountId: user.id, providerId: "credential", password });
  });
}

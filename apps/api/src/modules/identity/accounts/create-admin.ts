import type { NewAccount } from "@noon-kitchen/contracts";
import type { Database } from "../../../shared/database/index.js";
import { credentials, users } from "./accounts.schema.js";
import { buildCredential } from "./credential.js";

/** Ya hay una cuenta con ese email. */
export class EmailTakenError extends Error {
  constructor(email: string) {
    super(`Ya existe una cuenta con el email ${email}.`);
    this.name = "EmailTakenError";
  }
}

/** Crea una cuenta de administrador. Solo la usa el comando `admin:create`: ninguna ruta de la API llega acá. */
export async function createAdmin(database: Database, account: NewAccount): Promise<void> {
  await database.transaction(async (transaction) => {
    const [user] = await transaction
      .insert(users)
      .values({ name: account.name, email: account.email, role: "admin" })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });
    if (!user) throw new EmailTakenError(account.email);

    await transaction.insert(credentials).values(await buildCredential(user.id, account.password));
  });
}

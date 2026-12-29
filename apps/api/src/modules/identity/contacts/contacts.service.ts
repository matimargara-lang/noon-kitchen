import { Inject, Injectable } from "@nestjs/common";
import { inArray } from "drizzle-orm";
import { DATABASE, type Database, type DatabaseReader } from "../../../shared/database/index.js";
import { users } from "../accounts/accounts.schema.js";

/** Cómo escribirle a una persona. */
export interface Contact {
  name: string;
  email: string;
}

@Injectable()
export class ContactsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  /** Nombre y email de esas cuentas, para que otro módulo les avise algo sin leer sus tablas. */
  async find(
    userIds: string[],
    source: DatabaseReader = this.database,
  ): Promise<Map<string, Contact>> {
    const rows = await source
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(inArray(users.id, userIds));
    return new Map(rows.map(({ id, name, email }) => [id, { name, email }]));
  }
}

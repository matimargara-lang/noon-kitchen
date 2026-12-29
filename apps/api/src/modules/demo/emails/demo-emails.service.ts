import type { DemoEmail } from "@noon-kitchen/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { desc, inArray } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { ContactsService } from "../../identity/index.js";
import { DemoAccessService } from "../access/demo-access.service.js";
import { demoEmails } from "./demo-emails.schema.js";

/** Bandeja de emails de la demo (RF-83). */
@Injectable()
export class DemoEmailsService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly contactsService: ContactsService,
    private readonly demoAccessService: DemoAccessService,
  ) {}

  /** Los que recibió quien pregunta con cualquiera de sus cuentas, primero el último. */
  async findFor(userId: string): Promise<DemoEmail[]> {
    const userIds = await this.demoAccessService.findAccountsOf(userId);
    const contacts = await this.contactsService.find(userIds);
    const addresses = [...contacts.values()].map(({ email }) => email);
    const rows = await this.database
      .select()
      .from(demoEmails)
      .where(inArray(demoEmails.recipient, addresses))
      .orderBy(desc(demoEmails.createdAt));
    return rows.map(({ id, subject, body, createdAt }) => ({
      id,
      subject,
      body,
      sentAt: createdAt.toISOString(),
    }));
  }
}

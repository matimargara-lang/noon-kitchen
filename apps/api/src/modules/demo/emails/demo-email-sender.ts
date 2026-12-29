import { Inject, Injectable } from "@nestjs/common";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import type { Email, EmailSender } from "../../notifications/index.js";
import { demoEmails } from "./demo-emails.schema.js";

/** Adapter de la demo: guarda cada email en una bandeja. Nunca sale ninguno a internet (D-18). */
@Injectable()
export class DemoEmailSender implements EmailSender {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async send({ to, subject, text }: Email): Promise<void> {
    await this.database.insert(demoEmails).values({ recipient: to, subject, body: text });
  }
}

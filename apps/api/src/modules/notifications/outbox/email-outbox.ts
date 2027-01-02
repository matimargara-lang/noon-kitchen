import { Inject, Injectable, Logger } from "@nestjs/common";
import { asc, eq, lte } from "drizzle-orm";
import { DATABASE, type Database, type Transaction } from "../../../shared/database/index.js";
import { EMAIL_SENDER, type Email, type EmailSender } from "../email/email-sender.js";
import { pendingEmails } from "./pending-emails.schema.js";

/** Un email para enviar después, y hasta cuándo sirve. */
export interface ScheduledEmail extends Omit<Email, "idempotencyKey"> {
  expiresAt: Date;
}

/**
 * Bandeja de salida (patrón outbox). El aviso se anota en la misma transacción que el cambio que lo
 * causa y se envía después: si algo se corta o el proveedor no responde, la próxima tarea lo retoma.
 */
@Injectable()
export class EmailOutbox {
  private readonly logger = new Logger(EmailOutbox.name);

  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(EMAIL_SENDER) private readonly emailSender: EmailSender,
  ) {}

  /** Anota emails para enviar. Si la transacción se deshace, no sale ninguno. */
  async add(transaction: Transaction, emails: ScheduledEmail[]): Promise<void> {
    if (emails.length === 0) return;
    await transaction.insert(pendingEmails).values(
      emails.map(({ to, subject, text, expiresAt }) => ({
        recipient: to,
        subject,
        body: text,
        expiresAt,
      })),
    );
  }

  /** Envía lo anotado. Se puede repetir, y a la vez desde varios lugares: cada email sale una vez. */
  async sendPending(now: Date): Promise<void> {
    const expired = await this.database
      .delete(pendingEmails)
      .where(lte(pendingEmails.expiresAt, now))
      .returning({ id: pendingEmails.id });
    if (expired.length > 0) this.logger.error(`Vencieron ${expired.length} emails sin enviarse.`);

    const pending = await this.database
      .select({ id: pendingEmails.id })
      .from(pendingEmails)
      .orderBy(asc(pendingEmails.createdAt));
    for (const { id } of pending) {
      try {
        await this.sendOne(id);
      } catch (error: unknown) {
        // Uno que falla no frena a los demás: queda anotado para la próxima vuelta.
        this.logger.error(`No se pudo enviar el email ${id}.`, error);
      }
    }
  }

  private async sendOne(id: string): Promise<void> {
    await this.database.transaction(async (transaction) => {
      const [email] = await transaction
        .select()
        .from(pendingEmails)
        .where(eq(pendingEmails.id, id))
        // Si otra tarea lo está enviando, no lo espera: ya no le toca a esta.
        .for("update", { skipLocked: true });
      if (!email) return;
      await transaction.delete(pendingEmails).where(eq(pendingEmails.id, id));
      // Si falla, la transacción se deshace y el email vuelve a quedar anotado.
      const { recipient, subject, body } = email;
      // El reintento lleva la misma clave: si ya había salido, el proveedor no lo manda otra vez.
      await this.emailSender.send({ to: recipient, subject, text: body, idempotencyKey: id });
    });
  }
}

import { Injectable, Logger } from "@nestjs/common";
import type { Email, EmailSender } from "./email-sender.js";

/**
 * Adapter para desarrollo: muestra el email en la terminal en lugar de enviarlo.
 * No sirve para producción: los enlaces para elegir una contraseña quedarían en los registros.
 */
@Injectable()
export class ConsoleEmailSender implements EmailSender {
  private readonly logger = new Logger("Email");

  send({ to, subject, text }: Email): Promise<void> {
    this.logger.log(`Para: ${to}\nAsunto: ${subject}\n\n${text}\n`);
    return Promise.resolve();
  }
}

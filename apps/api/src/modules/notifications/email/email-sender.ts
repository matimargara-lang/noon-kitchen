export interface Email {
  to: string;
  subject: string;
  text: string;
}

/** Envía emails. Quien lo usa no sabe qué proveedor hay detrás (D-10). */
export interface EmailSender {
  send(email: Email): Promise<void>;
}

/** Token para pedirle a NestJS el que envía los emails. */
export const EMAIL_SENDER = Symbol("EMAIL_SENDER");

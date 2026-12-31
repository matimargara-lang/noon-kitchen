export interface Email {
  to: string;
  subject: string;
  text: string;
  /** Si se repite un envío con la misma clave, el email sale una sola vez. */
  idempotencyKey?: string;
}

/** Envía emails. Quien lo usa no sabe qué proveedor hay detrás (D-10). */
export interface EmailSender {
  send(email: Email): Promise<void>;
}

/** Token para pedirle a NestJS el que envía los emails. */
export const EMAIL_SENDER = Symbol("EMAIL_SENDER");

/**
 * Token para poner otro en su lugar. En el local nadie lo define; la demo pone el suyo, que guarda
 * los emails en una bandeja en vez de enviarlos (RF-83).
 */
export const EMAIL_SENDER_REPLACEMENT = Symbol("EMAIL_SENDER_REPLACEMENT");

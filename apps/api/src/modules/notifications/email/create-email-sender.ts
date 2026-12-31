import type { Env } from "../../../shared/config/env.js";
import { ConsoleEmailSender } from "./console-email-sender.js";
import type { EmailSender } from "./email-sender.js";
import { ResendEmailSender } from "./resend-email-sender.js";

/** Elige quién envía los emails: Resend si está su clave y, si no, se muestran en la terminal. */
export function createEmailSender(env: Pick<Env, "RESEND_API_KEY" | "EMAIL_FROM">): EmailSender {
  const { RESEND_API_KEY: apiKey, EMAIL_FROM: from } = env;
  if (apiKey === undefined || from === undefined) return new ConsoleEmailSender();
  return new ResendEmailSender({ apiKey, from });
}

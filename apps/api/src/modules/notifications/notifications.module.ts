import { Module } from "@nestjs/common";
import { readEnv } from "../../shared/config/env.js";
import { createEmailSender } from "./email/create-email-sender.js";
import { EMAIL_SENDER, EMAIL_SENDER_REPLACEMENT, type EmailSender } from "./email/email-sender.js";
import { EmailOutbox } from "./outbox/email-outbox.js";

/** Avisos por email. */
@Module({
  providers: [
    EmailOutbox,
    {
      provide: EMAIL_SENDER,
      useFactory: (replacement?: EmailSender) => replacement ?? createEmailSender(readEnv()),
      inject: [{ token: EMAIL_SENDER_REPLACEMENT, optional: true }],
    },
  ],
  exports: [EMAIL_SENDER, EmailOutbox],
})
export class NotificationsModule {}

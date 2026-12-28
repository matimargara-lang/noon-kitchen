import { Module } from "@nestjs/common";
import { ConsoleEmailSender } from "./email/console-email-sender.js";
import { EMAIL_SENDER } from "./email/email-sender.js";

/** Avisos por email. */
@Module({
  providers: [{ provide: EMAIL_SENDER, useClass: ConsoleEmailSender }],
  exports: [EMAIL_SENDER],
})
export class NotificationsModule {}

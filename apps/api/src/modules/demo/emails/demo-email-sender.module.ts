import { Global, Module } from "@nestjs/common";
import { EMAIL_SENDER_REPLACEMENT } from "../../notifications/index.js";
import { DemoEmailSender } from "./demo-email-sender.js";

/**
 * Reemplaza a quien envía los emails. Es global porque `notifications` no puede importarlo: no sabe
 * que la demo existe.
 */
@Global()
@Module({
  providers: [{ provide: EMAIL_SENDER_REPLACEMENT, useClass: DemoEmailSender }],
  exports: [EMAIL_SENDER_REPLACEMENT],
})
export class DemoEmailSenderModule {}

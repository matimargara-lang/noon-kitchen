export {
  EMAIL_SENDER,
  EMAIL_SENDER_REPLACEMENT,
  type Email,
  type EmailSender,
} from "./email/email-sender.js";
export { NotificationsModule } from "./notifications.module.js";
export { EmailOutbox, type ScheduledEmail } from "./outbox/email-outbox.js";

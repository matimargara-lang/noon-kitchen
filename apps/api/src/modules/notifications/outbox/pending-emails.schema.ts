import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Emails que todavía no salieron. Se borran al enviarlos: no hace falta guardar qué se le escribió a
 * cada persona.
 */
export const pendingEmails = pgTable(
  "pending_emails",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    recipient: text("recipient").notNull(),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    /** Después de esta hora ya no sirve, y no se envía. */
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("pending_emails_created_at_index").on(table.createdAt)],
);

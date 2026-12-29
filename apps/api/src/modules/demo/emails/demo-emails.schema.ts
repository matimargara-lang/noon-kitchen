import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** Emails que se habrían enviado (RF-83). El destinatario es la dirección: es lo que recibe quien envía. */
export const demoEmails = pgTable(
  "demo_emails",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    recipient: text("recipient").notNull(),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("demo_emails_recipient_index").on(table.recipient)],
);

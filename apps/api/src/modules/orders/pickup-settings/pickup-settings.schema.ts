import { sql } from "drizzle-orm";
import { check, integer, pgTable, time } from "drizzle-orm/pg-core";

/** Horario de retiro, duración y cupo de los turnos. Una sola fila, que carga una migración. */
export const pickupSettings = pgTable(
  "pickup_settings",
  {
    id: integer("id").primaryKey().default(1),
    opensAt: time("opens_at").notNull(),
    closesAt: time("closes_at").notNull(),
    slotMinutes: integer("slot_minutes").notNull(),
    slotCapacity: integer("slot_capacity").notNull(),
  },
  (table) => [
    check("pickup_settings_single_row_check", sql`${table.id} = 1`),
    check("pickup_settings_hours_check", sql`${table.closesAt} > ${table.opensAt}`),
    check("pickup_settings_minutes_check", sql`${table.slotMinutes} > 0`),
    check("pickup_settings_capacity_check", sql`${table.slotCapacity} > 0`),
  ],
);

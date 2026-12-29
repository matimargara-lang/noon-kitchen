import { date, integer, pgTable } from "drizzle-orm/pg-core";
import { shopTime } from "../shop-time-column.js";

/**
 * Horario de retiro de cada día con pedidos: si la configuración cambia, ese día conserva
 * el suyo (RN-38). Además es lo que se bloquea para repartir los lugares de a uno por vez.
 */
export const pickupDays = pgTable("pickup_days", {
  date: date("date").primaryKey(),
  opensAt: shopTime("opens_at").notNull(),
  closesAt: shopTime("closes_at").notNull(),
  slotMinutes: integer("slot_minutes").notNull(),
});

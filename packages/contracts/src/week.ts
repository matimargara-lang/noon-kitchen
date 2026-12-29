import { z } from "zod";

const SERVICE_DAYS = 5;
const MONDAY = 1;
const FRIDAY = 5;
const DAYS_IN_WEEK = 7;
/** Dónde está el local: sus fechas y sus horas son siempre las de ahí. */
export const SHOP_TIME_ZONE = "America/Argentina/Buenos_Aires";

/** Lunes que identifica a una semana, como `2027-01-04`. */
export const mondaySchema = z.iso
  .date("Escribí una fecha válida.")
  .refine((date) => toUtcDate(date).getUTCDay() === MONDAY, "La semana empieza un lunes.");

/** Día en que el local puede atender: de lunes a viernes (RN-01). */
export const serviceDateSchema = z.iso.date("Elegí una fecha válida.").refine((date) => {
  const weekday = toUtcDate(date).getUTCDay();
  return weekday >= MONDAY && weekday <= FRIDAY;
}, "Los sábados y domingos el local ya está cerrado.");

/** Días en que se vende esa semana, de lunes a viernes (RN-01). */
export function getServiceDays(monday: string): string[] {
  return Array.from({ length: SERVICE_DAYS }, (_, offset) => addDays(monday, offset));
}

/** Los de esa semana que todavía no pasaron, contando hoy. Si terminó, ninguno (RN-36). */
export function getDaysLeft(monday: string, today: string): string[] {
  return getServiceDays(monday).filter((date) => date >= today);
}

/** Fecha de hoy en el local, aunque quien mira esté en otro huso horario. */
export function getShopDate(now: Date): string {
  // «sv-SE» escribe las fechas como 2027-01-04.
  return new Intl.DateTimeFormat("sv-SE", { timeZone: SHOP_TIME_ZONE }).format(now);
}

/** Hora en el local, como `11:30`. */
export function getShopTime(now: Date): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: SHOP_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(now);
}

const LONG_DATE = new Intl.DateTimeFormat("es-AR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** `"2027-01-04"` → «lunes, 4 de enero». */
export function formatLongDate(date: string): string {
  return LONG_DATE.format(toUtcDate(date));
}

/** Lunes de la semana de esa fecha. El domingo pertenece a la semana que termina. */
export function getMondayOf(date: string): string {
  const daysSinceMonday = (toUtcDate(date).getUTCDay() - MONDAY + DAYS_IN_WEEK) % DAYS_IN_WEEK;
  return addDays(date, -daysSinceMonday);
}

/** Suma días a una fecha: `addDays("2027-01-29", 3)` → `"2027-02-01"`. */
export function addDays(date: string, days: number): string {
  const result = toUtcDate(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, "2027-01-04".length);
}

/** Siempre en UTC: con la hora local, una fecha sin hora podría correrse un día. */
function toUtcDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

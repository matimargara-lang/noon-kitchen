import { z } from "zod";

const SERVICE_DAYS = 5;
const MONDAY = 1;

/** Lunes que identifica a una semana, como `2027-01-04`. */
export const mondaySchema = z.iso
  .date("Escribí una fecha válida.")
  .refine((date) => toUtcDate(date).getUTCDay() === MONDAY, "La semana empieza un lunes.");

/** Días en que se vende esa semana, de lunes a viernes (RN-01). */
export function getServiceDays(monday: string): string[] {
  return Array.from({ length: SERVICE_DAYS }, (_, offset) => addDays(monday, offset));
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

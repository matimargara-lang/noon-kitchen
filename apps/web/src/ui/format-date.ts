import { addDays } from "@noon-kitchen/contracts";

const LONG_DATE = new Intl.DateTimeFormat("es-AR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

const SHORT_DATE = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** `"2027-01-04"` → «lunes, 4 de enero». */
export function formatLongDate(date: string): string {
  return LONG_DATE.format(new Date(`${date}T00:00:00Z`));
}

/** `"2027-01-04"` → «4 de enero». */
export function formatShortDate(date: string): string {
  return SHORT_DATE.format(new Date(`${date}T00:00:00Z`));
}

const FULL_DATE = new Intl.DateTimeFormat("es-AR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** `"2027-01-04"` → «lunes, 4 de enero de 2027». */
export function formatFullDate(date: string): string {
  return FULL_DATE.format(new Date(`${date}T00:00:00Z`));
}

const SHORT_WEEKDAY = new Intl.DateTimeFormat("es-AR", { weekday: "short", timeZone: "UTC" });

/** `"2027-01-04"` → «lun». */
export function formatShortWeekday(date: string): string {
  return SHORT_WEEKDAY.format(new Date(`${date}T00:00:00Z`));
}

/** `"2027-01-04"` → «4». */
export function formatDayNumber(date: string): string {
  return String(new Date(`${date}T00:00:00Z`).getUTCDate());
}

const WEEKDAY = new Intl.DateTimeFormat("es-AR", { weekday: "long", timeZone: "UTC" });

/** `"2027-01-04"` → «lunes». */
export function formatWeekday(date: string): string {
  return WEEKDAY.format(new Date(`${date}T00:00:00Z`));
}

const DAYS_TO_FRIDAY = 4;

/** Semana de atención a partir de su lunes: `"2027-01-04"` → «4 al 8 de enero». */
export function formatWeek(monday: string): string {
  const friday = addDays(monday, DAYS_TO_FRIDAY);
  const isSameMonth = monday.slice(0, "2027-01".length) === friday.slice(0, "2027-01".length);
  const start = isSameMonth ? formatDayNumber(monday) : formatShortDate(monday);
  return `${start} al ${formatShortDate(friday)}`;
}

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

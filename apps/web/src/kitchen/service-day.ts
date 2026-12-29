import { addDays, serviceDateSchema } from "@noon-kitchen/contracts";

const MAX_WEEKEND_DAYS = 2;

/** Esa fecha si el local atiende; si cae en fin de semana, el lunes o el viernes más cercano para ese lado. */
function skipWeekend(date: string, step: 1 | -1): string {
  const candidates = Array.from({ length: MAX_WEEKEND_DAYS + 1 }, (_, index) =>
    addDays(date, index * step),
  );
  return candidates.find((candidate) => serviceDateSchema.safeParse(candidate).success) ?? date;
}

/** El día que muestra la cocina: el pedido en la dirección, si sirve, o el próximo de atención. */
export function getKitchenDate(requested: string | null, today: string): string {
  const parsed = serviceDateSchema.safeParse(requested);
  return parsed.success ? parsed.data : skipWeekend(today, 1);
}

export function getPreviousServiceDay(date: string): string {
  return skipWeekend(addDays(date, -1), -1);
}

export function getNextServiceDay(date: string): string {
  return skipWeekend(addDays(date, 1), 1);
}

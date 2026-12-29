import { getServiceDays, type ClosedDay, type WeeklyMenu } from "@noon-kitchen/contracts";
import { formatWeekday } from "../ui/format-date.js";
import { keyOf, type DraftItem, type DraftItemErrors } from "./week-draft.js";

/** Un día de la semana que se está armando. */
export interface WeekDay {
  date: string;
  /** Ya no se puede cambiar (RN-36): se muestra lo que tuvo. */
  isPast: boolean;
  /** Por qué el local no abre ese día, o `null` si abre. */
  closedReason: string | null;
  items: DraftItem[];
  hasErrors: boolean;
}

interface WeekState {
  menu: WeeklyMenu;
  closedDays: ClosedDay[];
  draft: DraftItem[];
  errors: ReadonlyMap<string, DraftItemErrors>;
  today: string;
}

export function toWeekDays({ menu, closedDays, draft, errors, today }: WeekState): WeekDay[] {
  return getServiceDays(menu.monday).map((date) => {
    const items = draft.filter((item) => item.date === date);
    return {
      date,
      isPast: date < today,
      closedReason: closedDays.find((day) => day.date === date)?.reason ?? null,
      items,
      hasErrors: items.some((item) => errors.has(keyOf(item))),
    };
  });
}

/** «Revisar», «Cerrado», «Pasó», «1 plato» o «3 platos». */
export function describeDay({ isPast, closedReason, items, hasErrors }: WeekDay): string {
  if (hasErrors) return "Revisar";
  if (isPast) return "Pasó";
  if (closedReason !== null) return "Cerrado";
  return items.length === 1 ? "1 plato" : `${items.length} platos`;
}

const LIST = new Intl.ListFormat("es", { type: "conjunction" });

/** «Falta cargar: miércoles y viernes.» No cuenta los días cerrados ni los que ya pasaron. */
export function describeMissingDays(days: WeekDay[]): string {
  const missing = days
    .filter((day) => !day.isPast && day.closedReason === null && day.items.length === 0)
    .map((day) => formatWeekday(day.date));
  return missing.length > 0
    ? `Falta cargar: ${LIST.format(missing)}.`
    : "Todos los días tienen platos.";
}

/** Día por el que conviene empezar: el primero que se puede cambiar o, si no hay, el lunes. */
export function getStartingDate(days: WeekDay[]): string {
  const open = days.find((day) => !day.isPast && day.closedReason === null);
  return (open ?? days[0])?.date ?? "";
}

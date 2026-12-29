import { getMondayOf, type MenuDay, type Tag } from "@noon-kitchen/contracts";
import { filterDishes } from "./menu-filters.js";

/** Un día del calendario. */
export interface DayOption {
  date: string;
  isClosed: boolean;
  /** Platos de ese día que cumplen con los filtros. */
  dishCount: number;
}

export function toDayOption(day: MenuDay, selectedTags: Tag[]): DayOption {
  const isClosed = day.closedReason !== null;
  return {
    date: day.date,
    isClosed,
    dishCount: isClosed ? 0 : filterDishes(day.dishes, selectedTags).length,
  };
}

/** «Cerrado», «1 plato» o «3 platos». */
export function describeDayOption({ isClosed, dishCount }: DayOption): string {
  if (isClosed) return "Cerrado";
  return dishCount === 1 ? "1 plato" : `${dishCount} platos`;
}

interface Weeks {
  /** Lunes de la semana que se está viendo. */
  monday: string;
  /** Día al que se llega en cada dirección, o `null` si no hay otra semana publicada. */
  previousDate: string | null;
  nextDate: string | null;
}

/** Ubica la semana de `selectedDate` entre las publicadas, que pueden no ser seguidas. */
export function findWeeks(options: DayOption[], selectedDate: string): Weeks {
  const monday = getMondayOf(selectedDate);
  const weeks = [...Map.groupBy(options, ({ date }) => getMondayOf(date))];
  const previous = weeks.findLast(([otherMonday]) => otherMonday < monday);
  const next = weeks.find(([otherMonday]) => otherMonday > monday);
  return {
    monday,
    previousDate: previous ? getStartingDate(previous[1]) : null,
    nextDate: next ? getStartingDate(next[1]) : null,
  };
}

/** Primer día con platos para mostrar o, si no hay ninguno, el primero de la semana. */
function getStartingDate(week: DayOption[]): string | null {
  return (week.find(({ dishCount }) => dishCount > 0) ?? week[0])?.date ?? null;
}

/** Día con platos más cercano hacia adelante o, si no hay, el primero de los anteriores. */
export function findDateWithDishes(options: DayOption[], selectedDate: string): string | null {
  const withDishes = options.filter(({ dishCount }) => dishCount > 0);
  return (withDishes.find(({ date }) => date > selectedDate) ?? withDishes[0])?.date ?? null;
}

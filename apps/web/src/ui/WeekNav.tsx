import type { To } from "react-router";
import { ArrowLink } from "./ArrowLink.js";
import { formatWeek } from "./format-date.js";

interface WeekNavProps {
  /** Lunes de la semana que se está viendo. */
  monday: string;
  /** A dónde lleva cada flecha, o `null` si no hay otra semana para ese lado. */
  previousTo: To | null;
  nextTo: To | null;
}

/** Semana que se está viendo, con flechas para pasar a otra. */
export function WeekNav({ monday, previousTo, nextTo }: WeekNavProps) {
  return (
    <nav aria-label="Semanas" className="flex items-center justify-between gap-2">
      <p className="mr-2 text-lg font-semibold text-balance">{formatWeek(monday)}</p>
      <div className="flex gap-2">
        <ArrowLink label="Semana anterior" direction="previous" to={previousTo} />
        <ArrowLink label="Semana siguiente" direction="next" to={nextTo} />
      </div>
    </nav>
  );
}

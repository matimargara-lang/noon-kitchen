import { Link, useLocation, type To } from "react-router";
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
        <WeekArrow label="Semana anterior" path="m14.5 6-6 6 6 6" to={previousTo} />
        <WeekArrow label="Semana siguiente" path="m9.5 6 6 6-6 6" to={nextTo} />
      </div>
    </nav>
  );
}

interface WeekArrowProps {
  label: string;
  /** Dibujo de la flecha. */
  path: string;
  to: To | null;
}

/** Sin otra semana queda apagada, pero no desaparece: quien usa el teclado perdería su lugar. */
function WeekArrow({ label, path, to }: WeekArrowProps) {
  const currentLocation = useLocation();

  return (
    <Link
      to={to ?? currentLocation}
      preventScrollReset
      aria-label={label}
      aria-disabled={to === null}
      className="grid size-11 place-items-center rounded-full bg-gold-light hover:bg-gold aria-disabled:pointer-events-none aria-disabled:opacity-40"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-6 fill-none stroke-current stroke-[2.2]"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={path} />
      </svg>
    </Link>
  );
}

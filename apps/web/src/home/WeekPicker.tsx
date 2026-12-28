import { Link } from "react-router";
import { formatWeek } from "../ui/format-date.js";
import { findWeeks, type DayOption } from "./day-options.js";

interface WeekPickerProps {
  options: DayOption[];
  selectedDate: string;
}

/** Semana que se está viendo, con flechas para pasar a otra semana publicada. */
export function WeekPicker({ options, selectedDate }: WeekPickerProps) {
  const { monday, previousDate, nextDate } = findWeeks(options, selectedDate);

  return (
    <nav aria-label="Semanas" className="flex items-center justify-between gap-2">
      <p className="mr-2 text-lg font-semibold text-balance">{formatWeek(monday)}</p>
      <div className="flex gap-2">
        <WeekArrow
          label="Semana anterior"
          path="m14.5 6-6 6 6 6"
          date={previousDate}
          selectedDate={selectedDate}
        />
        <WeekArrow
          label="Semana siguiente"
          path="m9.5 6 6 6-6 6"
          date={nextDate}
          selectedDate={selectedDate}
        />
      </div>
    </nav>
  );
}

interface WeekArrowProps {
  label: string;
  /** Dibujo de la flecha. */
  path: string;
  /** Día al que lleva, o `null` si no hay otra semana publicada para ese lado. */
  date: string | null;
  selectedDate: string;
}

/** Sin otra semana queda apagada, pero no desaparece: quien usa el teclado perdería su lugar. */
function WeekArrow({ label, path, date, selectedDate }: WeekArrowProps) {
  return (
    <Link
      to={`?dia=${date ?? selectedDate}`}
      preventScrollReset
      aria-label={label}
      aria-disabled={date === null}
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

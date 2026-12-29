import { formatDayNumber, formatShortWeekday, formatWeekday } from "./format-date.js";

interface DayTextProps {
  date: string;
  /** Qué pasa ese día, por ejemplo «3 platos» o «Cerrado». */
  status: string;
}

/** Contenido de un día para elegir: nombre, número y estado. */
export function DayText({ date, status }: DayTextProps) {
  return (
    <>
      <span className="block text-sm font-semibold first-letter:uppercase sm:hidden">
        {formatShortWeekday(date)}
      </span>
      <span className="hidden font-semibold first-letter:uppercase sm:block">
        {formatWeekday(date)}
      </span>
      <span className="block font-title text-3xl leading-tight font-extrabold lining-nums sm:text-4xl">
        {formatDayNumber(date)}
      </span>
      <span className="block text-xs font-semibold sm:text-sm">{status}</span>
    </>
  );
}

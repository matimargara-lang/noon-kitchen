import { getMondayOf, getServiceDays } from "@noon-kitchen/contracts";
import { Link } from "react-router";
import { formatDayNumber, formatLongDate, formatShortWeekday } from "../ui/format-date.js";

interface DayPickerProps {
  dates: string[];
  selectedDate: string;
}

/** Días para elegir, como un calendario: una fila por semana, de lunes a viernes. */
export function DayPicker({ dates, selectedDate }: DayPickerProps) {
  return (
    <nav aria-label="Días" className="grid w-full max-w-md grid-cols-5 gap-2">
      {dates.map((date) => (
        <Link
          key={date}
          to={`?dia=${date}`}
          preventScrollReset
          aria-label={formatLongDate(date)}
          aria-current={date === selectedDate ? "true" : undefined}
          style={{ gridColumnStart: getColumn(date) }}
          className="rounded-2xl bg-gold-light py-2 text-center hover:bg-gold aria-[current]:bg-ink aria-[current]:text-white"
        >
          <span className="block text-sm first-letter:uppercase">{formatShortWeekday(date)}</span>
          <span className="block text-lg font-bold">{formatDayNumber(date)}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Lunes es la columna 1: si la semana empezó, los días que quedan siguen en su lugar. */
function getColumn(date: string): number {
  return getServiceDays(getMondayOf(date)).indexOf(date) + 1;
}

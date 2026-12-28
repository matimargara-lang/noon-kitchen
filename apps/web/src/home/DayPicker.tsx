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
    <nav aria-label="Días" className="mt-4 grid max-w-md grid-cols-5 gap-2">
      {dates.map((date) => (
        <Link
          key={date}
          to={`?dia=${date}`}
          aria-label={formatLongDate(date)}
          aria-current={date === selectedDate ? "true" : undefined}
          style={{ gridColumnStart: getColumn(date) }}
          className="rounded-lg border border-line py-2 text-center aria-[current]:border-brand aria-[current]:bg-brand aria-[current]:text-white"
        >
          <span className="block text-sm first-letter:uppercase">{formatShortWeekday(date)}</span>
          <span className="block text-lg font-semibold">{formatDayNumber(date)}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Lunes es la columna 1: si la semana empezó, los días que quedan siguen en su lugar. */
function getColumn(date: string): number {
  return getServiceDays(getMondayOf(date)).indexOf(date) + 1;
}

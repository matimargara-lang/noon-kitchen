import type { ClosedDay } from "@noon-kitchen/contracts";
import { Button } from "../ui/Button.js";
import { formatFullDate } from "../ui/format-date.js";

interface ClosedDayListProps {
  days: ClosedDay[];
  isBusy: boolean;
  onReopen: (day: ClosedDay) => void;
}

export function ClosedDayList({ days, isBusy, onReopen }: ClosedDayListProps) {
  if (days.length === 0) return <p>No hay días cerrados por delante.</p>;
  return (
    <ul className="divide-y divide-rule">
      {days.map((day) => (
        <li
          key={day.date}
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3"
        >
          <div className="min-w-0 break-words">
            <p className="font-bold first-letter:uppercase">{formatFullDate(day.date)}</p>
            <p>{day.reason}</p>
          </div>
          <Button
            variant="text"
            disabled={isBusy}
            onClick={() => onReopen(day)}
            aria-label={`Volver a abrir el ${formatFullDate(day.date)}`}
          >
            Volver a abrir
          </Button>
        </li>
      ))}
    </ul>
  );
}

import { getDayStyle } from "../ui/day-style.js";
import { DayText } from "../ui/DayText.js";
import { formatLongDate } from "../ui/format-date.js";
import { describeDay, type WeekDay } from "./week-days.js";

interface DayTabsProps {
  days: WeekDay[];
  selectedDate: string;
  onSelect: (date: string) => void;
}

/** Elige qué día se ve cuando los cinco no entran uno al lado del otro. */
export function DayTabs({ days, selectedDate, onSelect }: DayTabsProps) {
  return (
    <div
      role="group"
      aria-label="Días"
      className="grid grid-cols-5 gap-1 rounded-3xl bg-gold-light p-1.5 sm:p-2"
    >
      {days.map((day) => {
        const isSelected = day.date === selectedDate;
        const status = describeDay(day);
        return (
          <button
            key={day.date}
            type="button"
            aria-pressed={isSelected}
            aria-label={`${formatLongDate(day.date)}: ${status}`}
            onClick={() => onSelect(day.date)}
            className={getDayStyle({ isSelected, isMuted: day.items.length === 0 })}
          >
            <DayText date={day.date} status={status} />
          </button>
        );
      })}
    </div>
  );
}

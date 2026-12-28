import { getMondayOf, getServiceDays } from "@noon-kitchen/contracts";
import { Link } from "react-router";
import {
  formatDayNumber,
  formatLongDate,
  formatShortWeekday,
  formatWeekday,
} from "../ui/format-date.js";
import { describeDayOption, type DayOption } from "./day-options.js";

interface DayPickerProps {
  options: DayOption[];
  selectedDate: string;
}

/** Días de la semana elegida, de lunes a viernes. */
export function DayPicker({ options, selectedDate }: DayPickerProps) {
  const dates = getServiceDays(getMondayOf(selectedDate));

  return (
    <nav
      aria-label="Días"
      className="grid grid-cols-5 gap-1 rounded-3xl bg-gold-light p-1.5 sm:p-2"
    >
      {dates.map((date) => {
        const option = options.find((candidate) => candidate.date === date);
        // El menú llega desde hoy: si a la semana le falta un día, es porque ya pasó.
        if (!option) {
          return (
            <div key={date} className={`text-muted ${DAY_STYLE}`}>
              <DayText date={date} status="Pasó" />
            </div>
          );
        }
        return <DayLink key={date} option={option} isSelected={date === selectedDate} />;
      })}
    </nav>
  );
}

const DAY_STYLE = "rounded-[1.1rem] py-3 text-center sm:py-4";

function DayLink({ option, isSelected }: { option: DayOption; isSelected: boolean }) {
  const { date } = option;
  const status = describeDayOption(option);
  const isEmpty = option.dishCount === 0;

  return (
    <Link
      to={`?dia=${date}`}
      preventScrollReset
      aria-label={`${formatLongDate(date)}: ${status}`}
      aria-current={isSelected ? "true" : undefined}
      className={`${DAY_STYLE} ${getDayColors({ isSelected, isEmpty })}`}
    >
      <DayText date={date} status={status} />
    </Link>
  );
}

function DayText({ date, status }: { date: string; status: string }) {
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

/** Un día sin platos se ve apagado, pero se puede abrir: ahí se explica por qué. */
function getDayColors({ isSelected, isEmpty }: { isSelected: boolean; isEmpty: boolean }): string {
  if (isSelected) return "bg-ink text-page";
  return isEmpty ? "text-muted hover:bg-gold/60" : "hover:bg-gold";
}

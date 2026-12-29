import { getMondayOf, getServiceDays } from "@noon-kitchen/contracts";
import { Link } from "react-router";
import { getDayStyle } from "../ui/day-style.js";
import { DayText } from "../ui/DayText.js";
import { formatLongDate } from "../ui/format-date.js";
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
            <div key={date} className="rounded-[1.1rem] py-3 text-center text-muted sm:py-4">
              <DayText date={date} status="Pasó" />
            </div>
          );
        }
        return <DayLink key={date} option={option} isSelected={date === selectedDate} />;
      })}
    </nav>
  );
}

function DayLink({ option, isSelected }: { option: DayOption; isSelected: boolean }) {
  const { date } = option;
  const status = describeDayOption(option);

  return (
    <Link
      to={`?dia=${date}`}
      preventScrollReset
      aria-label={`${formatLongDate(date)}: ${status}`}
      aria-current={isSelected ? "true" : undefined}
      // Un día sin platos se puede abrir igual: ahí se explica por qué.
      className={getDayStyle({ isSelected, isMuted: option.dishCount === 0 })}
    >
      <DayText date={date} status={status} />
    </Link>
  );
}

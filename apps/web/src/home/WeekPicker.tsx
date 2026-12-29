import { WeekNav } from "../ui/WeekNav.js";
import { findWeeks, type DayOption } from "./day-options.js";

interface WeekPickerProps {
  options: DayOption[];
  selectedDate: string;
}

/** Pasa a otra semana publicada, en su primer día con platos. */
export function WeekPicker({ options, selectedDate }: WeekPickerProps) {
  const { monday, previousDate, nextDate } = findWeeks(options, selectedDate);

  return (
    <WeekNav
      monday={monday}
      previousTo={previousDate && `?dia=${previousDate}`}
      nextTo={nextDate && `?dia=${nextDate}`}
    />
  );
}

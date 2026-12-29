import { isOpenForOrders, ORDER_CUTOFF_TIME, type MenuDay } from "@noon-kitchen/contracts";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { useCanOrder } from "../purchase/use-can-order.js";
import { formatLongDate } from "../ui/format-date.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { describeDayOption, findDateWithDishes, toDayOption } from "./day-options.js";
import { TextLink } from "../ui/TextLink.js";
import { DayPicker } from "./DayPicker.js";
import { DishCard } from "./DishCard.js";
import { filterDishes, getFilterTags } from "./menu-filters.js";
import { MenuFilters } from "./MenuFilters.js";
import { WeekPicker } from "./WeekPicker.js";

/** Menú publicado, un día a la vez y con filtros (RF-16 y RF-17). */
export function PublicMenu({ days }: { days: MenuDay[] }) {
  const [searchParams] = useSearchParams();
  // Los filtros no van en la dirección: dicen algo de la salud de quien mira, y un enlace se comparte.
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());

  const day =
    days.find(({ date }) => date === searchParams.get("dia")) ??
    days.find(({ dishes }) => dishes.length > 0) ??
    days[0];
  if (!day) {
    return (
      <>
        <SectionTitle size="large">El menú de la semana</SectionTitle>
        <p className="mt-4">Todavía no publicamos el menú. Volvé a visitarnos pronto.</p>
      </>
    );
  }

  const filterTags = getFilterTags(days);
  const selectedTags = filterTags.filter((tag) => selectedIds.has(tag.id));
  const options = days.map((option) => toDayOption(option, selectedTags));

  return (
    <>
      <div className="grid items-center gap-x-8 gap-y-3 sm:flex sm:justify-between">
        <SectionTitle size="large">El menú de la semana</SectionTitle>
        <WeekPicker options={options} selectedDate={day.date} />
      </div>
      <div className="mt-4 grid gap-6 sm:mt-6">
        <DayPicker options={options} selectedDate={day.date} />
        {filterTags.length > 0 && (
          <MenuFilters tags={filterTags} selectedIds={selectedIds} onChange={setSelectedIds} />
        )}
      </div>
      <div className="mt-12">
        <div aria-live="polite" className="flex flex-wrap items-baseline gap-x-4">
          <SectionTitle>{formatLongDate(day.date)}</SectionTitle>
          <p className="text-muted">{describeDayOption(toDayOption(day, selectedTags))}</p>
        </div>
        <div className="mt-5">
          <DayContent
            day={day}
            dishes={filterDishes(day.dishes, selectedTags)}
            otherDate={findDateWithDishes(options, day.date)}
          />
        </div>
      </div>
    </>
  );
}

interface DayContentProps {
  day: MenuDay;
  /** Los platos del día que cumplen con los filtros. */
  dishes: MenuDay["dishes"];
  /** Otro día con platos que cumplen con los filtros, para proponerlo si este no tiene. */
  otherDate: string | null;
}

function DayContent({ day, dishes, otherDate }: DayContentProps) {
  const isCustomer = useCanOrder();
  const isOpen = isOpenForOrders(day.date, new Date());

  if (day.closedReason !== null) return <p>Ese día no abrimos: {day.closedReason}.</p>;
  if (day.dishes.length === 0) return <p>No hay platos para ese día.</p>;
  if (dishes.length === 0) {
    return otherDate !== null ? (
      <p>
        Ese día no hay platos que cumplan con los filtros. Sí hay el{" "}
        <TextLink to={`?dia=${otherDate}`}>{formatLongDate(otherDate)}</TextLink>.
      </p>
    ) : (
      <p>
        Por ahora ningún día tiene platos que cumplan con todos los filtros. Probá quitar alguno.
      </p>
    );
  }
  return (
    <>
      {!isOpen && (
        <p className="mb-6 font-semibold">
          Las reservas para hoy cerraron a las {ORDER_CUTOFF_TIME}. Podés pedir para otro día.
        </p>
      )}
      <ul className="grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {dishes.map((dish) => (
          <DishCard key={dish.id} dish={dish} date={day.date} canOrder={isCustomer && isOpen} />
        ))}
      </ul>
    </>
  );
}

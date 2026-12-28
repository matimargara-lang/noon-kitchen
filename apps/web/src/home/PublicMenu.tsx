import type { MenuDay } from "@noon-kitchen/contracts";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { formatLongDate } from "../ui/format-date.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { DayPicker } from "./DayPicker.js";
import { filterDishes, getFilterTags } from "./menu-filters.js";
import { MenuFilters } from "./MenuFilters.js";
import { OfferedDishList } from "./OfferedDishList.js";

/** Menú publicado, un día a la vez y con filtros (RF-16 y RF-17). */
export function PublicMenu({ days }: { days: MenuDay[] }) {
  const [searchParams] = useSearchParams();
  // Los filtros no van en la dirección: dicen algo de la salud de quien mira, y un enlace se comparte.
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());

  const day =
    days.find(({ date }) => date === searchParams.get("dia")) ??
    days.find(({ dishes }) => dishes.length > 0) ??
    days[0];
  if (!day)
    return <p className="mt-4">Todavía no publicamos el menú. Volvé a visitarnos pronto.</p>;

  const filterTags = getFilterTags(days);
  const selectedTags = filterTags.filter((tag) => selectedIds.has(tag.id));

  return (
    <>
      <DayPicker dates={days.map(({ date }) => date)} selectedDate={day.date} />
      {filterTags.length > 0 && (
        <MenuFilters tags={filterTags} selectedIds={selectedIds} onChange={setSelectedIds} />
      )}
      <section className="mt-6">
        <SectionTitle>{formatLongDate(day.date)}</SectionTitle>
        <DayContent day={day} dishes={filterDishes(day.dishes, selectedTags)} />
      </section>
    </>
  );
}

function DayContent({ day, dishes }: { day: MenuDay; dishes: MenuDay["dishes"] }) {
  if (day.closedReason !== null) {
    return <p className="mt-2">Ese día no abrimos: {day.closedReason}.</p>;
  }
  if (day.dishes.length === 0) return <p className="mt-2">No hay platos para ese día.</p>;
  if (dishes.length === 0) {
    return <p className="mt-2">Ningún plato de ese día cumple con lo que marcaste.</p>;
  }
  return <OfferedDishList dishes={dishes} />;
}

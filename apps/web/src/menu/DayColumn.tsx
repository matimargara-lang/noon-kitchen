import type { Dish } from "@noon-kitchen/contracts";
import { useRef } from "react";
import { Button } from "../ui/Button.js";
import { formatLongDate, formatShortDate, formatWeekday } from "../ui/format-date.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { DraftItemCard } from "./DraftItemCard.js";
import { PastItem } from "./PastItem.js";
import type { WeekDay } from "./week-days.js";
import { keyOf, type DraftItem, type DraftItemErrors } from "./week-draft.js";

interface DayColumnProps {
  day: WeekDay;
  dishes: Dish[];
  errors: ReadonlyMap<string, DraftItemErrors>;
  /** Abre la ventana para elegir platos. `null` si ya están todos. */
  onAdd: (() => void) | null;
  onChange: (item: DraftItem) => void;
  onRemove: (item: DraftItem) => void;
}

/** Un día del tablero, con sus platos. */
export function DayColumn({ day, dishes, errors, onAdd, onChange, onRemove }: DayColumnProps) {
  const { date, isPast, closedReason, items } = day;
  const columnRef = useRef<HTMLElement>(null);
  const isOpen = !isPast && closedReason === null;
  const findDish = (id: string) => dishes.find((dish) => dish.id === id);

  return (
    <section
      ref={columnRef}
      tabIndex={-1}
      aria-label={formatLongDate(date)}
      // La barra de guardar queda fija abajo: el margen evita que tape lo que tiene el foco.
      className={`@container flex h-full flex-col rounded-3xl p-4 outline-none [&_*]:scroll-mb-32 ${isOpen ? "bg-gold-light" : "bg-quiet"}`}
    >
      <SectionTitle>{formatWeekday(date)}</SectionTitle>
      <p className="text-sm text-muted">{formatShortDate(date)}</p>
      {isPast && <p className="mt-3 font-semibold">Ya pasó</p>}
      {!isPast && closedReason !== null && (
        <p className="mt-3 font-semibold">
          Cerrado: {closedReason}.{items.length > 0 && " Los clientes no van a ver estos platos."}
        </p>
      )}
      {items.length === 0 && closedReason === null && (
        <p className="mt-3 text-muted">{isPast ? "No tuvo platos." : "Todavía sin platos."}</p>
      )}
      <ul className="mt-3 divide-y divide-line/40">
        {items.map((item) =>
          isPast ? (
            <PastItem key={item.dishId} item={item} dish={findDish(item.dishId)} />
          ) : (
            <DraftItemCard
              key={item.dishId}
              item={item}
              dish={findDish(item.dishId)}
              errors={errors.get(keyOf(item)) ?? {}}
              onChange={onChange}
              onRemove={() => {
                onRemove(item);
                // El botón desaparece con el plato: el foco se queda en el día.
                columnRef.current?.focus({ preventScroll: true });
              }}
            />
          ),
        )}
      </ul>
      {isOpen && onAdd && (
        <div className="grid pt-3">
          <Button
            variant="secondary"
            onClick={onAdd}
            aria-label={`Agregar platos al ${formatLongDate(date)}`}
          >
            Agregar platos
          </Button>
        </div>
      )}
    </section>
  );
}

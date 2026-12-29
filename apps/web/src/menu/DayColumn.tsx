import type { Dish } from "@noon-kitchen/contracts";
import { useRef } from "react";
import { Button } from "../ui/Button.js";
import { formatLongDate, formatShortDate, formatWeekday } from "../ui/format-date.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { DraftItemCard } from "./DraftItemCard.js";
import { FixedItem } from "./FixedItem.js";
import type { UnavailableDish } from "./UnavailableDishDialog.js";
import type { WeekDay } from "./week-days.js";
import { keyOf, type DraftItem, type DraftItemErrors } from "./week-draft.js";

/** Un plato de un menú publicado: desde ese momento, alguien lo pudo reservar. */
export interface PublishedItem {
  id: string;
  isAvailable: boolean;
}

interface DayColumnProps {
  day: WeekDay;
  dishes: Dish[];
  errors: ReadonlyMap<string, DraftItemErrors>;
  /** Los ya publicados, por fecha y plato. */
  publishedItems: ReadonlyMap<string, PublishedItem>;
  /** Abre la ventana para elegir platos. `null` si ya están todos. */
  onAdd: (() => void) | null;
  onChange: (item: DraftItem) => void;
  onRemove: (item: DraftItem) => void;
  /** Avisa que uno ya publicado no se va a poder preparar. */
  onMarkUnavailable: (dish: UnavailableDish) => void;
}

/** Un día del tablero, con sus platos. */
export function DayColumn(props: DayColumnProps) {
  const { day, dishes, errors, publishedItems } = props;
  const { onAdd, onChange, onRemove, onMarkUnavailable } = props;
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
      className={`@container flex h-full flex-col rounded-3xl p-4 break-words [&_*]:scroll-mb-40 ${isOpen ? "bg-gold-light" : "bg-quiet"}`}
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
        {items.map((item) => {
          const dish = findDish(item.dishId);
          const published = publishedItems.get(keyOf(item));
          const isAvailable = published?.isAvailable ?? true;
          if (isPast || !isAvailable) {
            return (
              <FixedItem key={item.dishId} item={item} dish={dish} isAvailable={isAvailable} />
            );
          }
          return (
            <DraftItemCard
              key={item.dishId}
              item={item}
              dish={dish}
              errors={errors.get(keyOf(item)) ?? {}}
              onChange={onChange}
              onRemove={() => {
                onRemove(item);
                // El botón desaparece con el plato: el foco se queda en el día.
                columnRef.current?.focus({ preventScroll: true });
              }}
              onMarkUnavailable={
                published && isOpen
                  ? () => {
                      const name = dish?.name ?? "Plato desconocido";
                      onMarkUnavailable({ id: published.id, name, date });
                    }
                  : null
              }
            />
          );
        })}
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

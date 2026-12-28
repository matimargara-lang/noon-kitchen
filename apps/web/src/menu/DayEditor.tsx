import type { Dish } from "@noon-kitchen/contracts";
import { useId } from "react";
import { formatLongDate } from "../ui/format-date.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { FIELD_STYLE } from "../ui/field-style.js";
import { DraftItemRow } from "./DraftItemRow.js";
import { keyOf, type DraftItem, type DraftItemErrors } from "./week-draft.js";

interface DayEditorProps {
  date: string;
  /** Platos ofrecidos ese día. */
  items: DraftItem[];
  dishes: Dish[];
  /** Por qué el local no abre ese día, o `null` si abre. */
  closedReason: string | null;
  errors: ReadonlyMap<string, DraftItemErrors>;
  onAdd: (dishId: string) => void;
  onChange: (item: DraftItem) => void;
  onRemove: (item: DraftItem) => void;
}

export function DayEditor(props: DayEditorProps) {
  const { date, items, dishes, closedReason, errors, onAdd, onChange, onRemove } = props;
  const selectId = useId();
  const offeredIds = new Set(items.map((item) => item.dishId));
  const availableDishes = dishes.filter((dish) => dish.isActive && !offeredIds.has(dish.id));

  return (
    <section className="border-t border-rule py-5">
      <SectionTitle>{formatLongDate(date)}</SectionTitle>
      {closedReason !== null && (
        <p className="mt-2 font-semibold">
          Cerrado: {closedReason}.{items.length > 0 && " Los clientes no van a ver estos platos."}
        </p>
      )}
      {items.length > 0 ? (
        <ul>
          {items.map((item) => (
            <DraftItemRow
              key={item.dishId}
              item={item}
              dish={dishes.find((dish) => dish.id === item.dishId)}
              errors={errors.get(keyOf(item)) ?? {}}
              onChange={onChange}
              onRemove={() => onRemove(item)}
            />
          ))}
        </ul>
      ) : (
        closedReason === null && <p className="mt-2 text-muted">Sin platos.</p>
      )}
      {closedReason === null && availableDishes.length > 0 && (
        <div className="mt-3">
          <label htmlFor={selectId} className="sr-only">
            Agregar un plato al {formatLongDate(date)}
          </label>
          <select
            id={selectId}
            value=""
            onChange={(event) => onAdd(event.target.value)}
            className={`min-h-11 max-w-full ${FIELD_STYLE}`}
          >
            <option value="" disabled>
              Agregar un plato…
            </option>
            {availableDishes.map((dish) => (
              <option key={dish.id} value={dish.id}>
                {dish.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </section>
  );
}

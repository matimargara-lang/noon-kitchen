import type { Dish } from "@noon-kitchen/contracts";
import { useState } from "react";
import { describeTags } from "../dishes/describe-tags.js";
import { Button } from "../ui/Button.js";
import { ChoiceField } from "../ui/ChoiceField.js";
import { Dialog } from "../ui/Dialog.js";
import { formatLongDate } from "../ui/format-date.js";

interface DishPickerProps {
  date: string;
  /** Platos que ese día todavía no ofrece. */
  dishes: Dish[];
  onAdd: (dishIds: string[]) => void;
  onCancel: () => void;
}

/** Ventana para sumar uno o varios platos a un día. */
export function DishPicker({ date, dishes, onAdd, onCancel }: DishPickerProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const count = selectedIds.length;

  return (
    <Dialog title={`Platos para el ${formatLongDate(date)}`} onCancel={onCancel}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onAdd(selectedIds);
        }}
      >
        {/* El margen evita que los botones, fijos abajo, tapen el plato que tiene el foco. */}
        <ul className="divide-y divide-line/40 [&_input]:scroll-mb-32">
          {dishes.map(({ id, name, tags }) => (
            <li key={id} className="py-2">
              <ChoiceField
                type="checkbox"
                checked={selectedIds.includes(id)}
                onChange={({ target }) =>
                  setSelectedIds(
                    target.checked
                      ? [...selectedIds, id]
                      : selectedIds.filter((selectedId) => selectedId !== id),
                  )
                }
              >
                <span className="min-w-0 break-words">
                  <span className="block font-bold">{name}</span>
                  <span className="block text-sm text-muted">{describeTags(tags)}</span>
                </span>
              </ChoiceField>
            </li>
          ))}
        </ul>
        <div className="sticky -bottom-5 -mb-5 flex flex-wrap items-center gap-6 bg-gold-light py-5 sm:-bottom-8 sm:-mb-8 sm:pb-8">
          <Button type="submit" disabled={count === 0}>
            {count > 1 ? `Agregar ${count} platos` : "Agregar plato"}
          </Button>
          <Button variant="text" onClick={onCancel}>
            Cancelar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

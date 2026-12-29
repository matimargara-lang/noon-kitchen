import type { Dish, DishInput } from "@noon-kitchen/contracts";
import { useState } from "react";
import { Button } from "../ui/Button.js";
import { ChangeMessages } from "../ui/ChangeMessages.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { useChange } from "../ui/use-change.js";
import { DishDialog } from "./DishDialog.js";
import { DishList } from "./DishList.js";
import { createDish, setDishActive, updateDish, type Catalog } from "./dishes-api.js";

interface DishCatalogProps {
  catalog: Catalog;
  onChanged: () => Promise<void>;
}

/** Los platos del local. Se editan en una ventana, para no perder el menú que se esté armando. */
export function DishCatalog({ catalog, onChanged }: DishCatalogProps) {
  const { notice, problem, isBusy, apply } = useChange();
  /** Plato abierto, `"new"` para uno nuevo o `null` si la ventana está cerrada. */
  const [editing, setEditing] = useState<Dish | "new" | null>(null);

  async function handleSave(input: DishInput): Promise<void> {
    if (editing === "new") await createDish(input);
    else if (editing) await updateDish(editing.id, input);
    setEditing(null);
    await apply(onChanged, `Guardaste «${input.name}».`);
  }

  async function handleToggleActive({ id, name, isActive }: Dish): Promise<void> {
    await apply(
      async () => {
        await setDishActive(id, !isActive);
        await onChanged();
      },
      isActive ? `Diste de baja «${name}».` : `Volviste a ofrecer «${name}».`,
    );
  }

  const activeDishes = catalog.dishes.filter((dish) => dish.isActive);
  const retiredDishes = catalog.dishes.filter((dish) => !dish.isActive);
  const listProps = {
    isBusy,
    onEdit: setEditing,
    onToggleActive: (dish: Dish) => void handleToggleActive(dish),
  };

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle>Platos</SectionTitle>
        <Button variant="secondary" onClick={() => setEditing("new")}>
          Nuevo plato
        </Button>
      </div>
      <ChangeMessages notice={notice} problem={problem} />
      {activeDishes.length > 0 ? (
        <div className="mt-5">
          <DishList dishes={activeDishes} {...listProps} />
        </div>
      ) : (
        <p className="mt-4">Todavía no hay platos. Creá el primero con «Nuevo plato».</p>
      )}
      {retiredDishes.length > 0 && (
        <details className="mt-4">
          <summary className="min-h-11 cursor-pointer content-center font-semibold">
            Dados de baja ({retiredDishes.length})
          </summary>
          <DishList dishes={retiredDishes} {...listProps} />
        </details>
      )}
      {editing !== null && (
        <DishDialog
          dish={editing === "new" ? null : editing}
          tags={catalog.tags}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

import { settleReplacement, type MissingMeal, type OfferedDish } from "@noon-kitchen/contracts";
import { useState, type SubmitEvent } from "react";
import { useLoaded } from "../api/use-loaded.js";
import { describeTags } from "../dishes/describe-tags.js";
import { Button } from "../ui/Button.js";
import { ChoiceField } from "../ui/ChoiceField.js";
import { Dialog } from "../ui/Dialog.js";
import { formatPrice } from "../ui/format-price.js";
import { LoadProblem } from "../ui/LoadProblem.js";
import { fetchDishesOf } from "./purchase-api.js";

interface ReplaceMealDialogProps {
  date: string;
  meal: MissingMeal;
  problem: string | null;
  isBusy: boolean;
  /** Guarda el plato nuevo y devuelve si se pudo. */
  onSave: (dish: OfferedDish) => Promise<boolean>;
  onClose: () => void;
}

/** Elegir otro plato del mismo día en lugar del que falta (RF-35). */
export function ReplaceMealDialog(props: ReplaceMealDialogProps) {
  const { date, meal, problem, isBusy, onSave, onClose } = props;
  const { loaded, reload } = useLoaded((signal) => fetchDishesOf(date, signal));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const dishes =
    loaded.status === "ready"
      ? loaded.data.filter(({ available }) => available >= meal.quantity)
      : [];
  const selected = dishes.find((dish) => dish.id === selectedId);

  function handleClose(): void {
    if (!isBusy) onClose();
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!selected) return;
    // Si no se pudo, lo más probable es que se haya agotado: se muestra lo que queda ahora.
    if (!(await onSave(selected))) await reload();
  }

  return (
    <Dialog title={`Otro plato en lugar de ${meal.name}`} onCancel={handleClose}>
      <form onSubmit={(event) => void handleSubmit(event)}>
        {loaded.status === "loading" && <p role="status">Buscando platos…</p>}
        {loaded.status === "error" && (
          <LoadProblem message="No pudimos traer los platos." onRetry={() => void reload()} />
        )}
        {loaded.status === "ready" && dishes.length === 0 && (
          <p>No queda otro plato para ese día. Podés pedir el reembolso.</p>
        )}
        {dishes.length > 0 && (
          <fieldset>
            <legend>{describeQuantity(meal.quantity)}</legend>
            <ul className="mt-2 divide-y divide-line/40">
              {dishes.map((dish) => (
                <li key={dish.id} className="py-2">
                  <ChoiceField
                    type="radio"
                    name="plato"
                    checked={dish.id === selectedId}
                    onChange={() => setSelectedId(dish.id)}
                  >
                    <span className="min-w-0 break-words">
                      <span className="block font-bold">{dish.name}</span>
                      <span className="block text-sm">{describeDifference(meal, dish)}</span>
                      <span className="block text-sm text-muted">{describeTags(dish.tags)}</span>
                    </span>
                  </ChoiceField>
                </li>
              ))}
            </ul>
          </fieldset>
        )}
        <p role="alert" className="mt-4 font-semibold text-danger empty:hidden">
          {problem}
        </p>
        <div className="mt-6 flex flex-wrap gap-4">
          {dishes.length > 0 && (
            <Button type="submit" disabled={isBusy || !selected}>
              {isBusy ? "Guardando…" : "Elegir este plato"}
            </Button>
          )}
          <Button variant="secondary" onClick={handleClose}>
            Volver
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function describeQuantity(quantity: number): string {
  return quantity === 1
    ? "Va 1 vianda, igual que antes."
    : `Van ${quantity} viandas del mismo plato, igual que antes.`;
}

/** Qué pasa con la plata al elegirlo. Nunca se cobra de más (RN-30). */
function describeDifference({ price: paid, quantity }: MissingMeal, dish: OfferedDish): string {
  const { refund } = settleReplacement({ paid, offered: dish.price, quantity });
  return refund === null ? "No pagás nada más" : `Te devolvemos ${formatPrice(refund)}`;
}

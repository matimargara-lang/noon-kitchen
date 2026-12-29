import {
  ORDER_CUTOFF_TIME,
  getTotal,
  type CustomerOrder,
  type MissingMeal,
} from "@noon-kitchen/contracts";
import { useState } from "react";
import { Button } from "../ui/Button.js";
import { formatLongDate } from "../ui/format-date.js";
import { formatPrice } from "../ui/format-price.js";
import { refundMeal, replaceMeal } from "./purchase-api.js";
import { RefundMealDialog } from "./RefundMealDialog.js";
import { ReplaceMealDialog } from "./ReplaceMealDialog.js";

interface MissingMealSectionProps {
  order: CustomerOrder;
  meal: MissingMeal;
  problem: string | null;
  isBusy: boolean;
  /** Se abre una ventana: lo que pasó con el cambio anterior ya no importa. */
  onOpen: () => void;
  /** Hace el cambio, vuelve a traer los pedidos y avisa cómo salió. Devuelve si se pudo. */
  onApply: (change: () => Promise<void>, doneNotice: string) => Promise<boolean>;
}

/** Un plato que el local no puede preparar, y lo que el cliente puede elegir (RF-35). */
export function MissingMealSection(props: MissingMealSectionProps) {
  const { order, meal, problem, isBusy, onOpen, onApply } = props;
  const [openDialog, setOpenDialog] = useState<"replacement" | "refund" | null>(null);
  const cost = formatPrice(getTotal([meal]));
  const description = `${meal.quantity} × ${meal.name}`;
  const date = formatLongDate(order.date);

  function handleOpen(kind: "replacement" | "refund"): void {
    onOpen();
    setOpenDialog(kind);
  }

  return (
    <section
      aria-label={`Falta ${meal.name}`}
      className="mt-4 rounded-2xl border-2 border-ink p-4 break-words"
    >
      <p className="font-bold">No vamos a poder preparar {description}</p>
      <p className="mt-1">
        Elegí otro plato sin pagar nada más, o te devolvemos {cost}. Si no elegís antes de las{" "}
        {ORDER_CUTOFF_TIME} de ese día, te lo devolvemos.
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button
          onClick={() => handleOpen("replacement")}
          aria-label={`Elegir otro plato en lugar de ${meal.name}, para el ${date}`}
        >
          Elegir otro plato
        </Button>
        <Button
          variant="secondary"
          onClick={() => handleOpen("refund")}
          aria-label={`Pedir el reembolso de ${meal.name}, del ${date}`}
        >
          Pedir el reembolso
        </Button>
      </div>
      {openDialog === "replacement" && (
        <ReplaceMealDialog
          date={order.date}
          meal={meal}
          problem={problem}
          isBusy={isBusy}
          onSave={(dish) =>
            onApply(
              () => replaceMeal({ orderId: order.id, mealId: meal.id, dailyDishId: dish.id }),
              `Listo: el ${date} llevás ${meal.quantity} × ${dish.name}, con el mismo código.`,
            )
          }
          onClose={() => setOpenDialog(null)}
        />
      )}
      {openDialog === "refund" && (
        <RefundMealDialog
          description={description}
          cost={cost}
          isWholeOrder={order.meals.length === 0 && order.missingMeals.length === 1}
          problem={problem}
          isBusy={isBusy}
          onConfirm={() =>
            void onApply(
              () => refundMeal({ orderId: order.id, mealId: meal.id }),
              `Te devolvemos ${cost} por el mismo medio de pago.`,
            )
          }
          onClose={() => setOpenDialog(null)}
        />
      )}
    </section>
  );
}

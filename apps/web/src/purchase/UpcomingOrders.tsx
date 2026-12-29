import type { CustomerOrder } from "@noon-kitchen/contracts";
import { useState } from "react";
import { ChangeMessages } from "../ui/ChangeMessages.js";
import { formatLongDate } from "../ui/format-date.js";
import { formatPrice } from "../ui/format-price.js";
import { useChange } from "../ui/use-change.js";
import { CancelOrderDialog } from "./CancelOrderDialog.js";
import { ChangeTimeDialog } from "./ChangeTimeDialog.js";
import { MissingMealSection } from "./MissingMealSection.js";
import { OrderOptions } from "./OrderOptions.js";
import { OrderTicket } from "./OrderTicket.js";
import { cancelOrder, changePickupTime } from "./purchase-api.js";

interface UpcomingOrdersProps {
  orders: CustomerOrder[];
  /** Un pedido cambió: hay que volver a traerlos. */
  onChanged: () => Promise<void>;
}

/** La ventana abierta y de qué pedido es. */
interface OpenDialog {
  kind: "time" | "cancellation";
  orderId: string;
}

/** Pedidos que faltan retirar y lo que se puede hacer con cada uno (RF-30, RF-33 y RF-35). */
export function UpcomingOrders({ orders, onChanged }: UpcomingOrdersProps) {
  const [openDialog, setOpenDialog] = useState<OpenDialog | null>(null);
  const { notice, problem, isBusy, apply, clear } = useChange();
  const selected = orders.find((order) => order.id === openDialog?.orderId);

  function handleOpen(kind: OpenDialog["kind"], orderId: string): void {
    clear();
    setOpenDialog({ kind, orderId });
  }

  /** Hace el cambio, cierra la ventana y muestra cómo quedaron los pedidos. */
  function applyToOrder(change: () => Promise<void>, doneNotice: string): Promise<boolean> {
    return apply(async () => {
      await change();
      setOpenDialog(null);
      await onChanged();
    }, doneNotice);
  }

  async function handleCancel({ id, date, total }: CustomerOrder): Promise<void> {
    await applyToOrder(
      () => cancelOrder(id),
      `Cancelaste el pedido del ${formatLongDate(date)}. Te devolvemos ${formatPrice(total)} por el mismo medio de pago.`,
    );
  }

  function handleSaveTime({ id, date }: CustomerOrder, pickupTime: string): Promise<boolean> {
    return applyToOrder(
      () => changePickupTime(id, pickupTime),
      `Listo: el ${formatLongDate(date)} retirás a las ${pickupTime}, con el mismo código.`,
    );
  }

  return (
    <div className="not-has-[li]:not-has-[p:not(:empty)]:hidden">
      {orders.length > 0 && (
        <ul className="grid gap-5">
          {orders.map((order) => (
            <li key={order.id}>
              <OrderTicket order={order}>
                {order.missingMeals.map((meal) => (
                  <MissingMealSection
                    key={meal.id}
                    order={order}
                    meal={meal}
                    problem={problem}
                    isBusy={isBusy}
                    onOpen={clear}
                    onApply={applyToOrder}
                  />
                ))}
                <OrderOptions
                  order={order}
                  onChangeTime={() => handleOpen("time", order.id)}
                  onCancel={() => handleOpen("cancellation", order.id)}
                />
              </OrderTicket>
            </li>
          ))}
        </ul>
      )}
      <ChangeMessages notice={notice} problem={null} />
      {selected && openDialog?.kind === "time" && (
        <ChangeTimeDialog
          order={selected}
          problem={problem}
          isBusy={isBusy}
          onSave={(pickupTime) => handleSaveTime(selected, pickupTime)}
          onClose={() => setOpenDialog(null)}
        />
      )}
      {selected && openDialog?.kind === "cancellation" && (
        <CancelOrderDialog
          order={selected}
          problem={problem}
          isBusy={isBusy}
          onConfirm={() => void handleCancel(selected)}
          onClose={() => setOpenDialog(null)}
        />
      )}
    </div>
  );
}

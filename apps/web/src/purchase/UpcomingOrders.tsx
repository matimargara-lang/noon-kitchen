import type { CustomerOrder } from "@noon-kitchen/contracts";
import { useState } from "react";
import { ChangeMessages } from "../ui/ChangeMessages.js";
import { formatLongDate } from "../ui/format-date.js";
import { formatPrice } from "../ui/format-price.js";
import { useChange } from "../ui/use-change.js";
import { CancelOption } from "./CancelOption.js";
import { CancelOrderDialog } from "./CancelOrderDialog.js";
import { OrderTicket } from "./OrderTicket.js";
import { cancelOrder } from "./purchase-api.js";

interface UpcomingOrdersProps {
  orders: CustomerOrder[];
  /** Un pedido cambió: hay que volver a traerlos. */
  onChanged: () => Promise<void>;
}

/** Pedidos que faltan retirar, con la opción de cancelarlos (RF-30). */
export function UpcomingOrders({ orders, onChanged }: UpcomingOrdersProps) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const { notice, problem, isBusy, apply } = useChange();
  const cancelling = orders.find((order) => order.id === cancellingId);

  async function handleConfirm({ id, date, total }: CustomerOrder): Promise<void> {
    await apply(
      async () => {
        await cancelOrder(id);
        setCancellingId(null);
        await onChanged();
      },
      `Cancelaste el pedido del ${formatLongDate(date)}. Te devolvemos ${formatPrice(total)} por el mismo medio de pago.`,
    );
  }

  return (
    <div className="not-has-[li]:not-has-[p:not(:empty)]:hidden">
      {orders.length > 0 && (
        <ul className="grid gap-5">
          {orders.map((order) => (
            <li key={order.id}>
              <OrderTicket order={order}>
                <CancelOption order={order} onSelect={() => setCancellingId(order.id)} />
              </OrderTicket>
            </li>
          ))}
        </ul>
      )}
      <ChangeMessages notice={notice} problem={null} />
      {cancelling && (
        <CancelOrderDialog
          order={cancelling}
          problem={problem}
          isBusy={isBusy}
          onConfirm={() => void handleConfirm(cancelling)}
          onClose={() => setCancellingId(null)}
        />
      )}
    </div>
  );
}

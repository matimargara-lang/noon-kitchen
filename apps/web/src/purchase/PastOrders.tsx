import type { CustomerOrder } from "@noon-kitchen/contracts";
import { formatLongDate } from "../ui/format-date.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { countMeals, describeMeals } from "./cart.js";
import { describeRefund } from "./describe-refund.js";

/** Pedidos con los que ya no hay nada que hacer, y cómo terminó cada uno. */
export function PastOrders({ orders }: { orders: CustomerOrder[] }) {
  return (
    <section>
      <SectionTitle>Historial</SectionTitle>
      <ul className="mt-3 divide-y divide-rule border-y border-rule">
        {orders.map((order) => (
          <li key={order.id} className="flex flex-wrap justify-between gap-x-6 py-4">
            <span className="font-semibold first-letter:uppercase">
              {formatLongDate(order.date)}
            </span>
            <span className="text-muted">
              {describeMeals(countMeals(order.meals))}
              {describeEnding(order)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function describeEnding({ status, refund }: CustomerOrder): string {
  // También uno entregado: pudo faltarle un plato.
  const refundText = refund ? `. ${describeRefund(refund)}` : "";
  switch (status) {
    case "delivered":
      return `, entregado${refundText}`;
    case "not_picked_up":
      return `, no retirado${refundText}`;
    case "cancelled":
      return `, cancelado${refundText}`;
    default:
      return "";
  }
}

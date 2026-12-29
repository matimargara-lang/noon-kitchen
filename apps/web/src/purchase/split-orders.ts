import type { CustomerOrder, OrderStatus } from "@noon-kitchen/contracts";

interface SplitOrders {
  unpaid: CustomerOrder[];
  /** Pagados que todavía se retiran hoy o después, primero el más cercano. */
  upcoming: CustomerOrder[];
  /** Entregados, no retirados, cancelados o de días que ya pasaron, primero el de fecha más lejana. */
  past: CustomerOrder[];
}

/** Ya no hay nada que hacer con ellos, aunque sean de hoy o de otro día. */
const ENDED_STATUSES: OrderStatus[] = ["delivered", "not_picked_up", "cancelled"];

/** Reparte los pedidos, que llegan ordenados por fecha, según lo que se puede hacer con cada uno. */
export function splitOrders(orders: CustomerOrder[], today: string): SplitOrders {
  const paid = orders.filter((order) => order.status !== "pending_payment");
  const isPast = ({ status, date }: CustomerOrder) =>
    ENDED_STATUSES.includes(status) || date < today;
  return {
    unpaid: orders.filter((order) => order.status === "pending_payment"),
    upcoming: paid.filter((order) => !isPast(order)),
    past: paid.filter(isPast).reverse(),
  };
}

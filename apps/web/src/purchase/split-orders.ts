import type { CustomerOrder } from "@noon-kitchen/contracts";

interface SplitOrders {
  unpaid: CustomerOrder[];
  /** Pagados que se retiran hoy o después, primero el más cercano. */
  upcoming: CustomerOrder[];
  /** De días que ya pasaron, primero el más reciente. */
  past: CustomerOrder[];
}

/** Reparte los pedidos, que llegan ordenados por fecha, según lo que se puede hacer con cada uno. */
export function splitOrders(orders: CustomerOrder[], today: string): SplitOrders {
  const paid = orders.filter((order) => order.status === "confirmed");
  return {
    unpaid: orders.filter((order) => order.status === "pending_payment"),
    upcoming: paid.filter((order) => order.date >= today),
    past: paid.filter((order) => order.date < today).reverse(),
  };
}

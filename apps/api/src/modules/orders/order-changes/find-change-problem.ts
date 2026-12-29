import {
  formatLongDate,
  isOpenForOrders,
  ORDER_CUTOFF_TIME,
  type OrderStatus,
} from "@noon-kitchen/contracts";

/** Por qué un cliente ya no puede cambiar ni cancelar su pedido, o `null` si puede (RN-09, RN-10 y RN-20). */
export function findChangeProblem(
  { status, date }: { status: OrderStatus; date: string },
  now: Date,
): string | null {
  // Uno listo también se cambia: lo que vale es la hora, y la cocina pudo adelantarse.
  if (status !== "confirmed" && status !== "ready") {
    return "Este pedido ya no se puede cambiar ni cancelar.";
  }
  if (!isOpenForOrders(date, now)) {
    return `Se podía cambiar o cancelar hasta el ${formatLongDate(date)} a las ${ORDER_CUTOFF_TIME}.`;
  }
  return null;
}

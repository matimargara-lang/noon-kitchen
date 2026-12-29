import { isOpenForOrders, ORDER_CUTOFF_TIME, type CustomerOrder } from "@noon-kitchen/contracts";
import { Button } from "../ui/Button.js";
import { formatLongDate } from "../ui/format-date.js";

interface CancelOptionProps {
  order: CustomerOrder;
  onSelect: () => void;
}

/** Cancelar un pedido que todavía no se retiró, y hasta cuándo se puede (RN-09 y RN-10). */
export function CancelOption({ order, onSelect }: CancelOptionProps) {
  if (!isOpenForOrders(order.date, new Date())) {
    return (
      <p className="mt-4 text-sm">El plazo para cancelar terminó hoy a las {ORDER_CUTOFF_TIME}.</p>
    );
  }
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4">
      <Button
        variant="text"
        aria-label={`Cancelar pedido del ${formatLongDate(order.date)}`}
        onClick={onSelect}
      >
        Cancelar pedido
      </Button>
      <p className="text-sm">Hasta las {ORDER_CUTOFF_TIME} de ese día</p>
    </div>
  );
}

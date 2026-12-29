import { isOpenForOrders, ORDER_CUTOFF_TIME, type CustomerOrder } from "@noon-kitchen/contracts";
import { Button } from "../ui/Button.js";
import { formatLongDate } from "../ui/format-date.js";

interface OrderOptionsProps {
  order: CustomerOrder;
  onChangeTime: () => void;
  onCancel: () => void;
}

/** Lo que se puede hacer con un pedido que no se retiró, y hasta cuándo (RN-09, RN-10 y RN-20). */
export function OrderOptions({ order, onChangeTime, onCancel }: OrderOptionsProps) {
  if (!isOpenForOrders(order.date, new Date())) {
    return (
      <p className="mt-4 text-sm">
        El plazo para cambiarlo o cancelarlo terminó hoy a las {ORDER_CUTOFF_TIME}.
      </p>
    );
  }
  const date = formatLongDate(order.date);
  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-x-6">
        <Button
          variant="text"
          aria-label={`Cambiar horario del pedido del ${date}`}
          onClick={onChangeTime}
        >
          Cambiar horario
        </Button>
        <Button variant="text" aria-label={`Cancelar pedido del ${date}`} onClick={onCancel}>
          Cancelar pedido
        </Button>
      </div>
      <p className="text-sm">Hasta las {ORDER_CUTOFF_TIME} de ese día</p>
    </div>
  );
}

import type { CustomerOrder } from "@noon-kitchen/contracts";
import { Button } from "../ui/Button.js";
import { Dialog } from "../ui/Dialog.js";
import { formatLongDate } from "../ui/format-date.js";
import { formatPrice } from "../ui/format-price.js";

interface CancelOrderDialogProps {
  order: CustomerOrder;
  problem: string | null;
  isBusy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** Pide confirmar antes de cancelar: no se puede deshacer, y otra persona puede llevarse las viandas. */
export function CancelOrderDialog(props: CancelOrderDialogProps) {
  const { order, problem, isBusy, onConfirm, onClose } = props;

  function handleClose(): void {
    if (!isBusy) onClose();
  }

  return (
    <Dialog title={`¿Cancelar el pedido del ${formatLongDate(order.date)}?`} onCancel={handleClose}>
      <p>
        Te devolvemos <strong>{formatPrice(order.total)}</strong> por el mismo medio de pago. No se
        puede deshacer: tus viandas y tu horario quedan libres para otra persona.
      </p>
      <p role="alert" className="mt-4 font-semibold text-danger empty:hidden">
        {problem}
      </p>
      <div className="mt-6 flex flex-wrap gap-4">
        {/* Va primero porque recibe el foco: un Enter de más no tiene que cancelar nada. */}
        <Button variant="secondary" onClick={handleClose}>
          Conservar pedido
        </Button>
        <Button disabled={isBusy} onClick={onConfirm}>
          {isBusy ? "Cancelando…" : "Sí, cancelar pedido"}
        </Button>
      </div>
    </Dialog>
  );
}

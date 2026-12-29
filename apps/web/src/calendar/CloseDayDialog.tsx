import type { ClosedDay } from "@noon-kitchen/contracts";
import { Button } from "../ui/Button.js";
import { Dialog } from "../ui/Dialog.js";
import { formatLongDate } from "../ui/format-date.js";

interface CloseDayDialogProps {
  day: ClosedDay;
  /** Cuántos pedidos pagados tiene ese día. */
  orderCount: number;
  problem: string | null;
  isBusy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Pide confirmar antes de cerrar un día con pedidos: se cancelan y se devuelve la plata (RF-37). */
export function CloseDayDialog(props: CloseDayDialogProps) {
  const { day, orderCount, problem, isBusy, onConfirm, onCancel } = props;

  function handleCancel(): void {
    if (!isBusy) onCancel();
  }

  return (
    <Dialog title={`¿Cerrar el ${formatLongDate(day.date)}?`} onCancel={handleCancel}>
      <p>
        {orderCount === 1 ? (
          <>
            Hay <strong>un pedido pagado</strong> para ese día. Lo cancelamos, devolvemos la plata y
            avisamos por email con el motivo «{day.reason}».
          </>
        ) : (
          <>
            Hay <strong>{orderCount} pedidos pagados</strong> para ese día. Los cancelamos,
            devolvemos la plata y avisamos por email con el motivo «{day.reason}».
          </>
        )}
      </p>
      <p className="mt-3">Si después volvés a abrir ese día, siguen cancelados.</p>
      <p role="alert" className="mt-4 font-semibold text-danger empty:hidden">
        {problem}
      </p>
      <div className="mt-6 flex flex-wrap gap-4">
        {/* Va primero porque recibe el foco: un Enter de más no tiene que cancelar pedidos. */}
        <Button variant="secondary" onClick={handleCancel}>
          No cerrar
        </Button>
        <Button disabled={isBusy} onClick={onConfirm}>
          {isBusy ? "Cerrando…" : "Cerrar y devolver"}
        </Button>
      </div>
    </Dialog>
  );
}

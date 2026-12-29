import { isOpenForOrders, ORDER_CUTOFF_TIME } from "@noon-kitchen/contracts";
import { useLoaded } from "../api/use-loaded.js";
import { Button } from "../ui/Button.js";
import { Dialog } from "../ui/Dialog.js";
import { formatLongDate } from "../ui/format-date.js";
import { LoadProblem } from "../ui/LoadProblem.js";
import { useChange } from "../ui/use-change.js";
import { countOrdersWith, markUnavailable } from "./menu-api.js";

/** Un plato de un día que no se va a poder preparar. */
export interface UnavailableDish {
  id: string;
  name: string;
  date: string;
}

interface UnavailableDishDialogProps {
  dish: UnavailableDish;
  /** Quedó marcado: hay que volver a traer la semana. */
  onMarked: (notice: string) => Promise<void>;
  onClose: () => void;
}

/** Confirma que un plato no se va a poder preparar, y cuenta a quiénes afecta (RF-34). */
export function UnavailableDishDialog({ dish, onMarked, onClose }: UnavailableDishDialogProps) {
  const { id, name, date } = dish;
  const { loaded, reload } = useLoaded((signal) => countOrdersWith(id, signal));
  const { problem, isBusy, apply } = useChange();
  const day = formatLongDate(date);

  function handleClose(): void {
    if (!isBusy) onClose();
  }

  async function handleConfirm(): Promise<void> {
    await apply(async () => {
      await markUnavailable(id);
      await onMarked(`«${name}» ya no se ofrece el ${day}.`);
    }, "");
  }

  return (
    <Dialog title={`¿No va a haber ${name}?`} onCancel={handleClose}>
      {loaded.status === "loading" && <p role="status">Buscando pedidos…</p>}
      {loaded.status === "error" && (
        <LoadProblem message="No pudimos contar los pedidos." onRetry={() => void reload()} />
      )}
      {loaded.status === "ready" && (
        <p>
          Deja de ofrecerse el {day}, y no se puede deshacer.{" "}
          {describeEffect(loaded.data, isOpenForOrders(date, new Date()))}
        </p>
      )}
      <p role="alert" className="mt-4 font-semibold text-danger empty:hidden">
        {problem}
      </p>
      <div className="mt-6 flex flex-wrap gap-4">
        {/* Va primero porque recibe el foco: un Enter de más no tiene que avisarle a nadie. */}
        <Button variant="secondary" onClick={handleClose}>
          Conservar plato
        </Button>
        <Button disabled={isBusy || loaded.status !== "ready"} onClick={() => void handleConfirm()}>
          {isBusy ? "Marcando…" : "Marcar no disponible"}
        </Button>
      </div>
    </Dialog>
  );
}

function describeEffect(orderCount: number, canChoose: boolean): string {
  if (orderCount === 0) return "Ningún pedido sin terminar lo lleva.";
  const orders = orderCount === 1 ? "Un pedido lo lleva" : `${orderCount} pedidos lo llevan`;
  return canChoose
    ? `${orders}: avisamos por email para que elijan otro plato o el reembolso, hasta las ${ORDER_CUTOFF_TIME} de ese día.`
    : `${orders}: devolvemos lo que costó y avisamos por email.`;
}

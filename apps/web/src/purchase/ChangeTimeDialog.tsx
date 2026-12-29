import type { CustomerOrder } from "@noon-kitchen/contracts";
import { useState, type SubmitEvent } from "react";
import { useLoaded } from "../api/use-loaded.js";
import { Button } from "../ui/Button.js";
import { Dialog } from "../ui/Dialog.js";
import { formatLongDate } from "../ui/format-date.js";
import { LoadProblem } from "../ui/LoadProblem.js";
import { fetchPickupDay } from "./purchase-api.js";
import { SlotPicker } from "./SlotPicker.js";

const SLOT_NAME = "turno";

interface ChangeTimeDialogProps {
  order: CustomerOrder;
  problem: string | null;
  isBusy: boolean;
  /** Guarda el horario y devuelve si se pudo. */
  onSave: (pickupTime: string) => Promise<boolean>;
  onClose: () => void;
}

/** Elegir otro horario del mismo día para un pedido ya pagado (RF-33). */
export function ChangeTimeDialog(props: ChangeTimeDialogProps) {
  const { order, problem, isBusy, onSave, onClose } = props;
  const { loaded, reload } = useLoaded((signal) => fetchPickupDay(order.date, signal));
  const [hasSlotError, setHasSlotError] = useState(false);

  function handleClose(): void {
    if (!isBusy) onClose();
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const pickupTime = new FormData(event.currentTarget).get(SLOT_NAME);
    // El que estaba elegido pudo completarse recién.
    if (typeof pickupTime !== "string") {
      setHasSlotError(true);
      return;
    }
    if (pickupTime === order.pickupTime) {
      onClose();
      return;
    }
    // Si no se pudo, lo más probable es que se haya ocupado: se muestran los lugares de ahora.
    if (!(await onSave(pickupTime))) await reload();
  }

  return (
    <Dialog title={`Cambiar el horario del ${formatLongDate(order.date)}`} onCancel={handleClose}>
      <form noValidate onSubmit={(event) => void handleSubmit(event)}>
        {loaded.status === "loading" && <p role="status">Buscando horarios…</p>}
        {loaded.status === "error" && (
          <LoadProblem message="No pudimos traer los horarios." onRetry={() => void reload()} />
        )}
        {loaded.status === "ready" && (
          <SlotPicker
            date={order.date}
            pickupDay={loaded.data}
            name={SLOT_NAME}
            currentTime={order.pickupTime}
            hasError={hasSlotError}
            onChange={() => setHasSlotError(false)}
          />
        )}
        <p role="alert" className="mt-4 font-semibold text-danger empty:hidden">
          {problem}
        </p>
        <div className="mt-6 flex flex-wrap gap-4">
          <Button type="submit" disabled={isBusy || loaded.status !== "ready"}>
            {isBusy ? "Guardando…" : "Guardar horario"}
          </Button>
          <Button variant="secondary" onClick={handleClose}>
            Volver
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

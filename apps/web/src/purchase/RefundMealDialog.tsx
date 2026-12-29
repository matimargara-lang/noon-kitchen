import { Button } from "../ui/Button.js";
import { Dialog } from "../ui/Dialog.js";

interface RefundMealDialogProps {
  /** Qué se devuelve, como «2 × Tarta de verdura». */
  description: string;
  cost: string;
  /** Si el pedido no lleva nada más: al devolverlo, se cancela. */
  isWholeOrder: boolean;
  problem: string | null;
  isBusy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** Pide confirmar el reembolso de un plato que falta: no se puede deshacer. */
export function RefundMealDialog(props: RefundMealDialogProps) {
  const { description, cost, isWholeOrder, problem, isBusy, onConfirm, onClose } = props;

  function handleClose(): void {
    if (!isBusy) onClose();
  }

  return (
    <Dialog title={`¿Te devolvemos ${cost}?`} onCancel={handleClose}>
      <p>
        Es lo que pagaste por {description}. Vuelve por el mismo medio de pago y no se puede
        deshacer.{" "}
        {isWholeOrder
          ? "Es lo único que lleva tu pedido, así que se cancela."
          : "El resto de tu pedido sigue igual."}
      </p>
      <p role="alert" className="mt-4 font-semibold text-danger empty:hidden">
        {problem}
      </p>
      <div className="mt-6 flex flex-wrap gap-4">
        {/* Va primero porque recibe el foco: un Enter de más no tiene que devolver nada. */}
        <Button variant="secondary" onClick={handleClose}>
          Volver
        </Button>
        <Button disabled={isBusy} onClick={onConfirm}>
          {isBusy ? "Pidiendo…" : "Pedir el reembolso"}
        </Button>
      </div>
    </Dialog>
  );
}

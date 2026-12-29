import type { KitchenOrder } from "@noon-kitchen/contracts";
import { MealList } from "../purchase/MealList.js";
import { PickupCode } from "../purchase/PickupCode.js";
import { Button } from "../ui/Button.js";
import { useChange } from "../ui/use-change.js";
import { saveReadiness } from "./kitchen-api.js";

const STATUS_NAMES: Record<KitchenOrder["status"], string> = {
  confirmed: "Por preparar",
  ready: "Listo",
  delivered: "Entregado",
  not_picked_up: "No retirado",
};

const STATUS_STYLES: Record<KitchenOrder["status"], string> = {
  confirmed: "bg-gold-light",
  ready: "bg-tag",
  delivered: "bg-quiet text-muted",
  not_picked_up: "bg-quiet text-muted",
};

interface KitchenTicketProps {
  order: KitchenOrder;
  /** El pedido cambió, o alguien lo cambió antes: hay que volver a traer el día. */
  onOutdated: () => Promise<void>;
}

/** Comanda de un pedido: qué lleva, con qué código se rotula y si ya está listo (RF-52). */
export function KitchenTicket({ order, onOutdated }: KitchenTicketProps) {
  const { id, code, status, meals, missingMeals } = order;
  const { problem, isBusy, apply } = useChange();
  const isReady = status === "ready";
  const isWaiting = missingMeals.length > 0;
  const canChange = isReady || (status === "confirmed" && !isWaiting);

  async function handleToggle(): Promise<void> {
    await apply(() => saveReadiness(id, !isReady), "");
    await onOutdated();
  }

  return (
    <article className={`flex h-full flex-col rounded-2xl p-4 ${STATUS_STYLES[status]}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="font-title text-2xl font-extrabold lining-nums">
          <PickupCode code={code} />
        </h3>
        <p role="status" className="text-sm font-bold">
          {STATUS_NAMES[status]}
        </p>
      </div>
      <div className="mt-2 flex-1">
        <MealList meals={meals} />
        {isWaiting && (
          <div className="mt-3">
            <p className="font-bold">No disponible, espera al cliente:</p>
            <MealList meals={missingMeals} />
          </div>
        )}
      </div>
      {canChange && (
        <div className="mt-3">
          {/* Es el mismo botón en los dos estados: quien usa teclado no pierde el foco. */}
          <Button
            variant={isReady ? "text" : "secondary"}
            aria-disabled={isBusy}
            aria-label={`${isReady ? "Deshacer listo" : "Marcar listo"}: pedido ${[...code].join(" ")}`}
            onClick={() => {
              if (!isBusy) void handleToggle();
            }}
          >
            {isReady ? "Deshacer" : "Marcar listo"}
          </Button>
        </div>
      )}
      <p role="alert" className="mt-2 font-semibold text-danger empty:hidden">
        {problem}
      </p>
    </article>
  );
}

import { ORDER_CUTOFF_TIME } from "@noon-kitchen/contracts";
import { useRef, useState, type SubmitEvent } from "react";
import { UserError } from "../api/send-json.js";
import { Button } from "../ui/Button.js";
import { formatPrice } from "../ui/format-price.js";
import { PageTitle } from "../ui/PageTitle.js";
import { Panel } from "../ui/Panel.js";
import { countMeals, describeMeals, getCartTotal, hasShortage, type CartOrder } from "./cart.js";
import { OrderSection } from "./OrderSection.js";
import { createPurchase, type PurchaseOptions } from "./purchase-api.js";

interface PurchaseFormProps {
  orders: CartOrder[];
  pickupDays: PurchaseOptions["pickupDays"];
  /** Algo cambió mientras se elegía: hay que volver a traer el menú y los turnos. */
  onOutdated: () => Promise<void>;
  /** La compra quedó guardada y hay que ir a pagarla. */
  onDone: (purchaseId: string) => Promise<void>;
}

/** Repaso del pedido, con el horario de cada día y las condiciones antes de pagar (RF-20 a RF-22). */
export function PurchaseForm({ orders, pickupDays, onOutdated, onDone }: PurchaseFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [datesWithoutSlot, setDatesWithoutSlot] = useState<ReadonlySet<string>>(new Set());
  const [problem, setProblem] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const mealCount = countMeals(orders.flatMap((order) => order.lines));

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const slotByDate = new Map(orders.map(({ date }) => [date, data.get(slotNameOf(date))]));
    const missingDates = orders.map(({ date }) => date).filter((date) => !slotByDate.get(date));

    setProblem(null);
    setDatesWithoutSlot(new Set(missingDates));
    const [firstMissing] = missingDates;
    if (firstMissing !== undefined) {
      form.querySelector<HTMLElement>(`[name="${slotNameOf(firstMissing)}"]:enabled`)?.focus();
      return;
    }
    if (hasShortage(orders)) {
      setProblem("De algún plato no quedan tantas viandas. Revisá las cantidades marcadas.");
      return;
    }

    setIsSending(true);
    try {
      const purchase = await createPurchase({
        orders: orders.map(({ date, lines }) => ({
          date,
          pickupTime: String(slotByDate.get(date)),
          meals: lines.map(({ dish, quantity }) => ({ dailyDishId: dish.id, quantity })),
        })),
      });
      await onDone(purchase.id);
    } catch (error: unknown) {
      if (!(error instanceof UserError)) throw error;
      setProblem(error.message);
      await onOutdated();
    } finally {
      setIsSending(false);
    }
  }

  function handleSlotChange(date: string): void {
    setDatesWithoutSlot((dates) => new Set([...dates].filter((other) => other !== date)));
  }

  return (
    <form
      ref={formRef}
      tabIndex={-1}
      aria-label="Mi pedido"
      className="outline-none"
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
    >
      <PageTitle>Mi pedido</PageTitle>
      <div className="mt-8 grid items-start gap-x-14 gap-y-12 lg:grid-cols-[1fr_22rem]">
        <div className="grid gap-14">
          {orders.map((order) => {
            const pickupDay = pickupDays.get(order.date);
            return (
              pickupDay && (
                <OrderSection
                  key={order.date}
                  order={order}
                  pickupDay={pickupDay}
                  slotName={slotNameOf(order.date)}
                  hasSlotError={datesWithoutSlot.has(order.date)}
                  onSlotChange={() => handleSlotChange(order.date)}
                  onDishRemoved={() => formRef.current?.focus({ preventScroll: true })}
                />
              )
            );
          })}
        </div>
        <div className="lg:sticky lg:top-24">
          <Panel>
            <p>{describeMeals(mealCount)}</p>
            <p className="font-title text-4xl font-extrabold tracking-tight lining-nums">
              {formatPrice(getCartTotal(orders))}
            </p>
            <h2 className="mt-6 font-bold">Antes de pagar</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                Podés cancelar hasta las {ORDER_CUTOFF_TIME} del día de retiro y te devolvemos todo.
              </li>
              <li>Después de esa hora, no hay reembolso.</li>
              <li>Si no lo retirás ese día, el pedido se pierde.</li>
            </ul>
            <p role="alert" className="mt-5 font-semibold text-danger empty:hidden">
              {problem}
            </p>
            <div className="mt-6 grid">
              <Button type="submit" disabled={isSending}>
                {isSending ? "Guardando tu lugar…" : "Ir a pagar"}
              </Button>
            </div>
          </Panel>
        </div>
      </div>
    </form>
  );
}

function slotNameOf(date: string): string {
  return `turno-${date}`;
}

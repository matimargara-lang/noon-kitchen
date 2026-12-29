import type { PickupOrder } from "@noon-kitchen/contracts";
import { useEffect, useRef } from "react";
import { MealList } from "../purchase/MealList.js";
import { Button } from "../ui/Button.js";
import { formatLongDate } from "../ui/format-date.js";
import { SectionTitle } from "../ui/SectionTitle.js";

interface FoundOrderProps {
  order: PickupOrder;
  isBusy: boolean;
  onDeliver: () => void;
}

/** El pedido del cliente y lo que se puede hacer con él. */
export function FoundOrder({ order, isBusy, onDeliver }: FoundOrderProps) {
  const articleRef = useRef<HTMLElement>(null);

  useEffect(() => {
    // Un lector de pantalla lee el pedido, y con Tab se llega al botón. En un teléfono, baja el teclado.
    articleRef.current?.focus();
  }, []);

  return (
    <article
      ref={articleRef}
      tabIndex={-1}
      aria-label="Pedido encontrado"
      className="grid overflow-hidden rounded-3xl bg-gold-light outline-none sm:grid-cols-[1fr_17rem]"
    >
      <div className="p-5 sm:p-8">
        <SectionTitle>Turno de las {order.pickupTime}</SectionTitle>
        <p className="mt-1 font-semibold first-letter:uppercase">{formatLongDate(order.date)}</p>
        <div className="mt-4 text-lg">
          <MealList meals={order.meals} />
        </div>
      </div>
      <div className="grid content-center gap-4 border-t-2 border-dashed border-page bg-gold p-5 sm:border-t-0 sm:border-l-2">
        <DeliveryNote order={order} />
        {order.delivery.status === "allowed" && (
          <Button disabled={isBusy} onClick={onDeliver}>
            {isBusy ? "Entregando…" : "Entregar pedido"}
          </Button>
        )}
      </div>
    </article>
  );
}

function DeliveryNote({ order }: { order: PickupOrder }) {
  const { delivery, isReady } = order;
  if (delivery.status === "blocked") {
    return (
      <div>
        <p className="font-bold">No se puede entregar</p>
        <p className="mt-1">{delivery.reason}</p>
      </div>
    );
  }
  return (
    <p className="font-semibold">
      {isReady
        ? "La cocina ya lo terminó."
        : "La cocina todavía no lo marcó como listo. Fijate que esté completo."}
    </p>
  );
}

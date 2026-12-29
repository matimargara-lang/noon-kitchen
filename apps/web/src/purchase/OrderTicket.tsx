import type { CustomerOrder } from "@noon-kitchen/contracts";
import type { ReactNode } from "react";
import { formatLongDate } from "../ui/format-date.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { describeRefund } from "./describe-refund.js";
import { MealList } from "./MealList.js";
import { PickupCode } from "./PickupCode.js";

interface OrderTicketProps {
  order: CustomerOrder;
  /** Lo que se puede hacer con el pedido. */
  children?: ReactNode;
}

/** Un pedido pagado: cuándo se retira, con qué código y qué lleva (RF-25). */
export function OrderTicket({ order, children }: OrderTicketProps) {
  const { date, pickupCode, meals } = order;
  const canPickUp = order.status === "confirmed" || order.status === "ready";

  return (
    <article className="grid overflow-hidden rounded-3xl bg-gold-light sm:grid-cols-[1fr_17rem]">
      <div className="p-5 sm:p-8">
        <SectionTitle>{formatLongDate(date)}</SectionTitle>
        <p className="mt-1 font-semibold">{describePickup(order)}</p>
        {order.status === "ready" && <p>Ya está listo: podés retirarlo antes de tu turno.</p>}
        {canPickUp && order.refund && <p>{describeRefund(order.refund)}</p>}
        {meals.length > 0 && (
          <div className="mt-4">
            <MealList meals={meals} />
          </div>
        )}
        {children}
      </div>
      {pickupCode !== null && canPickUp && (
        <div className="grid content-center border-t-2 border-dashed border-page bg-gold px-5 py-4 sm:border-t-0 sm:border-l-2 sm:text-center">
          <p className="text-sm font-semibold">Código de retiro</p>
          <p className="font-title text-4xl font-extrabold tracking-wide lining-nums">
            <PickupCode code={pickupCode} />
          </p>
        </div>
      )}
    </article>
  );
}

function describePickup({ status, pickupTime, refund }: CustomerOrder): string {
  switch (status) {
    case "delivered":
      return "Ya lo retiraste";
    case "not_picked_up":
      return "Nadie lo retiró a tiempo";
    case "cancelled":
      return refund ? `Cancelado. ${describeRefund(refund)}` : "Cancelado";
    default:
      return `Retirás a las ${pickupTime}`;
  }
}

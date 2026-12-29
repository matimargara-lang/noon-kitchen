import type { CustomerOrder } from "@noon-kitchen/contracts";
import { formatLongDate } from "../ui/format-date.js";
import { SectionTitle } from "../ui/SectionTitle.js";

const CODE_GROUP_LENGTH = 3;

/** Un pedido pagado: cuándo se retira, con qué código y qué lleva (RF-25). */
export function OrderTicket({ order }: { order: CustomerOrder }) {
  const { date, pickupTime, pickupCode, meals } = order;

  return (
    <article className="grid overflow-hidden rounded-3xl bg-gold-light sm:grid-cols-[1fr_17rem]">
      <div className="p-5 sm:p-8">
        <SectionTitle>{formatLongDate(date)}</SectionTitle>
        <p className="mt-1 font-semibold">Retirás a las {pickupTime}</p>
        <ul className="mt-4 space-y-1">
          {meals.map(({ name, quantity }) => (
            <li key={name} className="flex gap-2 break-words">
              <span className="min-w-6 font-bold tabular-nums">{quantity}</span>
              <span className="min-w-0">{name}</span>
            </li>
          ))}
        </ul>
      </div>
      {pickupCode !== null && (
        <div className="grid content-center border-t-2 border-dashed border-page bg-gold px-5 py-4 sm:border-t-0 sm:border-l-2 sm:text-center">
          <p className="text-sm font-semibold">Código de retiro</p>
          {/* Sin traducir: el traductor del navegador podría cambiarle una letra. */}
          <p
            translate="no"
            className="font-title text-4xl font-extrabold tracking-wide whitespace-nowrap lining-nums"
          >
            {/* Letra por letra: si no, un lector de pantalla intenta pronunciarlo. */}
            <span className="sr-only">{[...pickupCode].join(" ")}</span>
            <span aria-hidden="true">
              {pickupCode.slice(0, CODE_GROUP_LENGTH)} {pickupCode.slice(CODE_GROUP_LENGTH)}
            </span>
          </p>
        </div>
      )}
    </article>
  );
}

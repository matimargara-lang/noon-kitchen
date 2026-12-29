import {
  getShopDate,
  isOpenForOrders,
  ORDER_CUTOFF_TIME,
  type KitchenDay,
} from "@noon-kitchen/contracts";
import { useSearchParams } from "react-router";
import { useLoaded } from "../api/use-loaded.js";
import { useReloadOnReturn } from "../api/use-reload-on-return.js";
import { MealList } from "../purchase/MealList.js";
import { ArrowLink } from "../ui/ArrowLink.js";
import { Button } from "../ui/Button.js";
import { formatLongDate } from "../ui/format-date.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { PageTitle } from "../ui/PageTitle.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { TextLink } from "../ui/TextLink.js";
import { DishTotals } from "./DishTotals.js";
import { groupBySlot, type KitchenSlot } from "./group-by-slot.js";
import { fetchKitchenDay } from "./kitchen-api.js";
import { KitchenTicket } from "./KitchenTicket.js";
import { getKitchenDate, getNextServiceDay, getPreviousServiceDay } from "./service-day.js";

const DAY_PARAM = "dia";

/** Producción de un día y pedidos por turno (RF-50 a RF-52). */
export function KitchenPage() {
  const [searchParams] = useSearchParams();
  const date = getKitchenDate(searchParams.get(DAY_PARAM), getShopDate(new Date()));

  return (
    <>
      <title>Cocina · Noon Kitchen</title>
      <PageTitle>Para preparar</PageTitle>
      <nav aria-label="Días" className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-lg font-semibold first-letter:uppercase">{formatLongDate(date)}</p>
        <div className="flex gap-2">
          <ArrowLink
            label="Día anterior"
            direction="previous"
            to={`?${DAY_PARAM}=${getPreviousServiceDay(date)}`}
          />
          <ArrowLink
            label="Día siguiente"
            direction="next"
            to={`?${DAY_PARAM}=${getNextServiceDay(date)}`}
          />
        </div>
      </nav>
      <div className="mt-6">
        {/* La `key` vuelve a cargar todo si cambia el día. */}
        <KitchenDayView key={date} date={date} />
      </div>
    </>
  );
}

function KitchenDayView({ date }: { date: string }) {
  const { loaded, reload } = useLoaded((signal) => fetchKitchenDay(date, signal));
  useReloadOnReturn(reload);

  return (
    <LoadedContent
      loaded={loaded}
      loadingText="Cargando los pedidos…"
      problemText="No pudimos traer los pedidos."
      onRetry={reload}
    >
      {(day) => <DayWork day={day} onReload={reload} />}
    </LoadedContent>
  );
}

function DayWork({ day, onReload }: { day: KitchenDay; onReload: () => Promise<void> }) {
  const { date, dishes, orders } = day;
  if (dishes.length === 0 && orders.length === 0) {
    return <p>Ese día no hay platos: el local no abre o falta publicar el menú.</p>;
  }

  return (
    <>
      {dishes.length > 0 && <DishTotals dishes={dishes} />}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6">
        <p className="text-sm text-muted">
          {isOpenForOrders(date, new Date())
            ? `Todavía se puede reservar, hasta las ${ORDER_CUTOFF_TIME} de ese día: estos números pueden subir.`
            : "Ya no entran más pedidos web para este día."}
        </p>
        <Button variant="text" onClick={() => void onReload()}>
          Actualizar
        </Button>
      </div>
      {orders.length === 0 ? (
        <div className="mt-8">
          <p>No hay pedidos pagados para este día.</p>
          <TextLink to={`?${DAY_PARAM}=${getNextServiceDay(date)}`}>Ver el día siguiente</TextLink>
        </div>
      ) : (
        <div className="mt-8 grid gap-10">
          {groupBySlot(orders).map((slot) => (
            <SlotSection key={slot.time} slot={slot} onOutdated={onReload} />
          ))}
        </div>
      )}
    </>
  );
}

interface SlotSectionProps {
  slot: KitchenSlot;
  onOutdated: () => Promise<void>;
}

/** Un turno: a la izquierda, todo lo que hay que tener a esa hora; a la derecha, cada pedido. */
function SlotSection({ slot, onOutdated }: SlotSectionProps) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-rule pt-6 lg:grid-cols-[17rem_1fr]">
      <div>
        <SectionTitle>Turno de las {slot.time}</SectionTitle>
        <div className="mt-2">
          <MealList meals={slot.meals} />
        </div>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {slot.orders.map((order) => (
          <li key={order.id}>
            <KitchenTicket order={order} onOutdated={onOutdated} />
          </li>
        ))}
      </ul>
    </section>
  );
}

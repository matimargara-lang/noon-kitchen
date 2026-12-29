import { getShopDate, type CustomerOrder } from "@noon-kitchen/contracts";
import { useLoaded } from "../api/use-loaded.js";
import { ButtonLink } from "../ui/ButtonLink.js";
import { formatLongDate } from "../ui/format-date.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { PageTitle } from "../ui/PageTitle.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { TextLink } from "../ui/TextLink.js";
import { countMeals, describeMeals } from "./cart.js";
import { OrderTicket } from "./OrderTicket.js";
import { fetchOrders } from "./purchase-api.js";
import { splitOrders } from "./split-orders.js";

/** Pedidos de quien inició sesión (RF-26). */
export function MyOrdersPage() {
  const { loaded, reload } = useLoaded(fetchOrders);

  return (
    <>
      <title>Mis pedidos · Noon Kitchen</title>
      <PageTitle>Mis pedidos</PageTitle>
      <div className="mt-8">
        <LoadedContent
          loaded={loaded}
          loadingText="Cargando tus pedidos…"
          problemText="No pudimos traer tus pedidos."
          onRetry={reload}
        >
          {(orders) => (orders.length === 0 ? <NoOrders /> : <OrderGroups orders={orders} />)}
        </LoadedContent>
      </div>
    </>
  );
}

function OrderGroups({ orders }: { orders: CustomerOrder[] }) {
  const { unpaid, upcoming, past } = splitOrders(orders, getShopDate(new Date()));
  // Cada cliente tiene una sola compra sin pagar (RN-39).
  const unpaidPurchaseId = unpaid[0]?.purchaseId;

  return (
    <div className="grid gap-12">
      {unpaidPurchaseId !== undefined && (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-3xl border-2 border-ink p-5 sm:px-8">
          <p className="font-semibold">Tenés un pedido guardado sin pagar.</p>
          <ButtonLink to={`/compra/${unpaidPurchaseId}`}>Ir a pagarlo</ButtonLink>
        </div>
      )}
      {upcoming.length > 0 && (
        <ul className="grid gap-5">
          {upcoming.map((order) => (
            <li key={order.id}>
              <OrderTicket order={order} />
            </li>
          ))}
        </ul>
      )}
      {past.length > 0 && (
        <section>
          <SectionTitle>Anteriores</SectionTitle>
          <ul className="mt-3 divide-y divide-rule border-y border-rule">
            {past.map((order) => (
              <li key={order.id} className="flex flex-wrap justify-between gap-x-6 py-4">
                <span className="font-semibold first-letter:uppercase">
                  {formatLongDate(order.date)}
                </span>
                <span className="text-muted">
                  {describeMeals(countMeals(order.meals))}
                  {order.status === "delivered" && ", entregado"}
                  {order.status === "not_picked_up" && ", no retirado"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div>
        <TextLink to="/#menu">Pedir más viandas</TextLink>
      </div>
    </div>
  );
}

function NoOrders() {
  return (
    <>
      <p>Todavía no hiciste ninguno. Elegí tus platos en el menú de la semana.</p>
      <div className="mt-6">
        <ButtonLink to="/#menu">Ver el menú</ButtonLink>
      </div>
    </>
  );
}

import { getShopDate, type CustomerOrder } from "@noon-kitchen/contracts";
import { useLoaded } from "../api/use-loaded.js";
import { ButtonLink } from "../ui/ButtonLink.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { PageTitle } from "../ui/PageTitle.js";
import { TextLink } from "../ui/TextLink.js";
import { PastOrders } from "./PastOrders.js";
import { fetchOrders } from "./purchase-api.js";
import { splitOrders } from "./split-orders.js";
import { UpcomingOrders } from "./UpcomingOrders.js";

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
          {(orders) =>
            orders.length === 0 ? <NoOrders /> : <OrderGroups orders={orders} onChanged={reload} />
          }
        </LoadedContent>
      </div>
    </>
  );
}

interface OrderGroupsProps {
  orders: CustomerOrder[];
  onChanged: () => Promise<void>;
}

function OrderGroups({ orders, onChanged }: OrderGroupsProps) {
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
      {/* Aunque quede vacía: ahí se avisa que el último pedido se canceló. */}
      <UpcomingOrders orders={upcoming} onChanged={onChanged} />
      {past.length > 0 && <PastOrders orders={past} />}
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

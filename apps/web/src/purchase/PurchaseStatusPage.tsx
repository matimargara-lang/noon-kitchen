import type { OrderMeal, PurchaseDetail } from "@noon-kitchen/contracts";
import { useEffect, useEffectEvent } from "react";
import { useParams } from "react-router";
import { useLoaded } from "../api/use-loaded.js";
import { ButtonLink } from "../ui/ButtonLink.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { MessagePage } from "../ui/MessagePage.js";
import { NotFoundPage } from "../ui/NotFoundPage.js";
import { TextLink } from "../ui/TextLink.js";
import { OrderTicket } from "./OrderTicket.js";
import { fetchPurchase } from "./purchase-api.js";
import { UnpaidPurchase } from "./UnpaidPurchase.js";

/** Cómo salió una compra: acá se vuelve después de pagar (RF-24, RF-25 y RF-27). */
export function PurchaseStatusPage() {
  const { id } = useParams();
  // La `key` vuelve a cargar todo si cambia la compra.
  return id === undefined ? <NotFoundPage /> : <PurchaseStatus key={id} purchaseId={id} />;
}

function PurchaseStatus({ purchaseId }: { purchaseId: string }) {
  const { loaded, reload } = useLoaded((signal) => fetchPurchase(purchaseId, signal));

  const reloadIfRestored = useEffectEvent((event: PageTransitionEvent) => {
    if (event.persisted) void reload();
  });
  useEffect(() => {
    // Al volver atrás desde el pago, el navegador muestra la pantalla como quedó: puede estar vieja.
    const handlePageShow = (event: PageTransitionEvent): void => reloadIfRestored(event);
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  return (
    <>
      <title>Tu compra · Noon Kitchen</title>
      <LoadedContent
        loaded={loaded}
        loadingText="Buscando tu compra…"
        problemText="No pudimos traer tu compra."
        onRetry={reload}
      >
        {(purchase) => {
          switch (purchase.status) {
            case "pending_payment":
              return <UnpaidPurchase purchase={purchase} onOutdated={reload} />;
            case "paid":
              return <PaidPurchase purchase={purchase} />;
            case "expired":
              return <ExpiredPurchase refund={purchase.refund} />;
          }
        }}
      </LoadedContent>
    </>
  );
}

function PaidPurchase({ purchase }: { purchase: PurchaseDetail }) {
  const activeCount = purchase.orders.filter((order) => order.status !== "cancelled").length;
  const { title, text } = describePaidPurchase(activeCount);

  return (
    <MessagePage title={title}>
      <p>{text}</p>
      <ul className="mt-6 grid w-full gap-5">
        {purchase.orders.map((order) => (
          <li key={order.id}>
            <OrderTicket order={order}>
              {order.missingMeals.length > 0 && (
                <p className="mt-4 font-semibold">
                  No vamos a poder preparar {listMeals(order.missingMeals)}. Elegí qué hacer en «Mis
                  pedidos».
                </p>
              )}
            </OrderTicket>
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <TextLink to="/mis-pedidos">Ver todos mis pedidos</TextLink>
      </div>
    </MessagePage>
  );
}

const LIST = new Intl.ListFormat("es", { type: "conjunction" });

/** «1 × Tarta de verdura y 2 × Bowl». */
function listMeals(meals: OrderMeal[]): string {
  return LIST.format(meals.map(({ name, quantity }) => `${quantity} × ${name}`));
}

/** `activeCount`: cuántos de sus pedidos siguen en pie. */
function describePaidPurchase(activeCount: number): { title: string; text: string } {
  switch (activeCount) {
    case 0:
      return { title: "Tu compra se canceló", text: "Ya no hay nada para retirar." };
    case 1:
      return {
        title: "Tu pedido está confirmado",
        text: "Mostrá este código en el sector de retiros, sin hacer la fila.",
      };
    default:
      return {
        title: "Tus pedidos están confirmados",
        text: "Cada día tiene su código. Mostralo en el sector de retiros, sin hacer la fila.",
      };
  }
}

function ExpiredPurchase({ refund }: { refund: PurchaseDetail["refund"] }) {
  return (
    <MessagePage title="Se venció el plazo para pagar">
      <p>Soltamos las viandas y el horario que te habíamos guardado.</p>
      {refund !== null && (
        <p className="font-semibold">
          {refund === "done"
            ? "Tu pago llegó tarde, así que te lo devolvimos completo por el mismo medio."
            : "Tu pago llegó tarde. Te lo estamos devolviendo completo por el mismo medio."}
        </p>
      )}
      <div className="mt-4">
        <ButtonLink to="/#menu">Volver al menú</ButtonLink>
      </div>
    </MessagePage>
  );
}

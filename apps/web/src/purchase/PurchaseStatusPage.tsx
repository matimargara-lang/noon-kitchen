import type { PurchaseDetail } from "@noon-kitchen/contracts";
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
  const isSingle = purchase.orders.length === 1;

  return (
    <MessagePage title={isSingle ? "Tu pedido está confirmado" : "Tus pedidos están confirmados"}>
      <p>
        {isSingle
          ? "Mostrá este código en el sector de retiros, sin hacer la fila."
          : "Cada día tiene su código. Mostralo en el sector de retiros, sin hacer la fila."}
      </p>
      <ul className="mt-6 grid w-full gap-5">
        {purchase.orders.map((order) => (
          <li key={order.id}>
            <OrderTicket order={order} />
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <TextLink to="/mis-pedidos">Ver todos mis pedidos</TextLink>
      </div>
    </MessagePage>
  );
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

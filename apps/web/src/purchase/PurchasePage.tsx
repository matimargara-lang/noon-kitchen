import { getShopTime, type PendingPurchase } from "@noon-kitchen/contracts";
import { useState } from "react";
import { useLoaded } from "../api/use-loaded.js";
import { Button } from "../ui/Button.js";
import { ButtonLink } from "../ui/ButtonLink.js";
import { formatPrice } from "../ui/format-price.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { MessagePage } from "../ui/MessagePage.js";
import { matchCart } from "./cart.js";
import { getCart, saveCart } from "./cart-store.js";
import { fetchPurchaseOptions } from "./purchase-api.js";
import { PurchaseForm } from "./PurchaseForm.js";
import { useCart } from "./use-cart.js";

/** Pantalla para revisar lo elegido y comprarlo. */
export function PurchasePage() {
  const { items, remove } = useCart();
  const [purchase, setPurchase] = useState<PendingPurchase | null>(null);
  const { loaded, reload } = useLoaded((signal) =>
    fetchPurchaseOptions([...new Set(getCart().map((item) => item.date))], signal),
  );

  function handleDone(done: PendingPurchase): void {
    setPurchase(done);
    saveCart([]);
  }

  if (purchase) {
    return (
      <MessagePage title="Guardamos tu lugar">
        <p>
          Tenés hasta las {getShopTime(new Date(purchase.expiresAt))} para pagar{" "}
          {formatPrice(purchase.total)}.
        </p>
        <p>Todavía no se puede pagar en la web. A esa hora, el pedido se cancela solo.</p>
      </MessagePage>
    );
  }
  if (items.length === 0) return <EmptyCart />;

  return (
    <>
      <title>Mi pedido · Noon Kitchen</title>
      <LoadedContent
        loaded={loaded}
        loadingText="Cargando tu pedido…"
        problemText="No pudimos traer tu pedido."
        onRetry={reload}
      >
        {({ days, pickupDays }) => {
          const { orders, missing } = matchCart(items, days, new Date());
          // Un día agregado desde otra pestaña después de abrir esta: faltan traer sus turnos.
          if (orders.some(({ date }) => !pickupDays.has(date))) {
            return (
              <MessagePage title="Tu pedido cambió">
                <p>Agregaste otro día desde otra pestaña.</p>
                <Button onClick={() => void reload()}>Actualizar</Button>
              </MessagePage>
            );
          }
          return (
            <>
              {missing.length > 0 && (
                <div className="mb-8 flex flex-wrap items-center gap-x-6 rounded-3xl bg-gold-light px-5 py-3">
                  <p>
                    {missing.length === 1
                      ? "Un plato que elegiste ya no se puede pedir."
                      : `${missing.length} platos que elegiste ya no se pueden pedir.`}
                  </p>
                  <Button variant="text" onClick={() => remove(missing)}>
                    {missing.length === 1 ? "Sacarlo" : "Sacarlos"}
                  </Button>
                </div>
              )}
              {orders.length > 0 && (
                <PurchaseForm
                  orders={orders}
                  pickupDays={pickupDays}
                  onOutdated={reload}
                  onDone={handleDone}
                />
              )}
            </>
          );
        }}
      </LoadedContent>
    </>
  );
}

function EmptyCart() {
  return (
    <MessagePage title="Tu pedido está vacío">
      <p>Elegí tus platos en el menú de la semana. Podés pedir para varios días.</p>
      <div className="mt-4">
        <ButtonLink to="/#menu">Ver el menú</ButtonLink>
      </div>
    </MessagePage>
  );
}

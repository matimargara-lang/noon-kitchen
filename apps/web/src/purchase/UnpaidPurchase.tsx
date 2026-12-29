import { getShopTime, type PurchaseDetail } from "@noon-kitchen/contracts";
import { useState } from "react";
import { UserError } from "../api/send-json.js";
import { Button } from "../ui/Button.js";
import { formatPrice } from "../ui/format-price.js";
import { MessagePage } from "../ui/MessagePage.js";
import { startPayment } from "./purchase-api.js";

interface UnpaidPurchaseProps {
  purchase: PurchaseDetail;
  /** La compra venció o ya se pagó: hay que volver a traerla. */
  onOutdated: () => Promise<void>;
}

/** Compra guardada que todavía se puede pagar. */
export function UnpaidPurchase({ purchase, onOutdated }: UnpaidPurchaseProps) {
  const [problem, setProblem] = useState<string | null>(null);
  const [isOpening, setIsOpening] = useState(false);

  async function handlePay(): Promise<void> {
    setProblem(null);
    setIsOpening(true);
    try {
      window.location.assign(await startPayment(purchase.id));
    } catch (error: unknown) {
      if (!(error instanceof UserError)) throw error;
      setProblem(error.message);
      await onOutdated();
    } finally {
      setIsOpening(false);
    }
  }

  return (
    <MessagePage
      title={purchase.wasRejected ? "No se pudo hacer el pago" : "Falta pagar tu pedido"}
    >
      {purchase.wasRejected && <p>No te cobramos nada. Podés probar de nuevo o con otro medio.</p>}
      <p>
        Te guardamos las viandas y el horario hasta las{" "}
        <strong>{getShopTime(new Date(purchase.expiresAt))}</strong>.
      </p>
      <p role="alert" className="font-semibold text-danger empty:hidden">
        {problem}
      </p>
      <div className="mt-4">
        <Button disabled={isOpening} onClick={() => void handlePay()}>
          {isOpening ? "Abriendo el pago…" : `Pagar ${formatPrice(purchase.total)}`}
        </Button>
      </div>
    </MessagePage>
  );
}

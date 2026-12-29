import type { SimulatedCharge, SimulatedDecision } from "@noon-kitchen/contracts";
import { useParams } from "react-router";
import { useLoaded } from "../api/use-loaded.js";
import { Button } from "../ui/Button.js";
import { ChangeMessages } from "../ui/ChangeMessages.js";
import { formatPrice } from "../ui/format-price.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { NotFoundPage } from "../ui/NotFoundPage.js";
import { PageTitle } from "../ui/PageTitle.js";
import { Panel } from "../ui/Panel.js";
import { TextLink } from "../ui/TextLink.js";
import { useChange } from "../ui/use-change.js";
import { decideCharge, fetchCharge } from "./simulated-payment-api.js";

/**
 * Ocupa el lugar de la pantalla de Mercado Pago. No pide datos de una tarjeta a propósito:
 * nadie tiene que escribir los suyos en una demo.
 */
export function SimulatedPaymentPage() {
  const { id } = useParams();
  return id === undefined ? <NotFoundPage /> : <SimulatedPayment key={id} chargeId={id} />;
}

function SimulatedPayment({ chargeId }: { chargeId: string }) {
  const { loaded, reload } = useLoaded((signal) => fetchCharge(chargeId, signal));

  return (
    <>
      <title>Pago simulado · Noon Kitchen</title>
      <PageTitle>Pago simulado</PageTitle>
      <p className="mt-4">
        Esto es una demo: no se cobra nada. Elegí cómo querés que salga el pago.
      </p>
      <div className="mt-8">
        <LoadedContent
          loaded={loaded}
          loadingText="Cargando el pago…"
          problemText="No encontramos este pago."
          onRetry={reload}
        >
          {(charge) => <ChargeDecision chargeId={chargeId} charge={charge} />}
        </LoadedContent>
      </div>
    </>
  );
}

function ChargeDecision({ chargeId, charge }: { chargeId: string; charge: SimulatedCharge }) {
  const { problem, isBusy, apply } = useChange();
  const { amount, status, returnUrl } = charge;

  async function handleDecide(decision: SimulatedDecision): Promise<void> {
    const isDecided = await apply(() => decideCharge(chargeId, decision), "Volviendo a la tienda…");
    // Reemplaza a esta pantalla: volver atrás no tiene que traer un pago ya resuelto.
    if (isDecided) window.location.replace(returnUrl);
  }

  return (
    <Panel>
      <p>Total a pagar</p>
      <p className="font-title text-5xl font-extrabold tracking-tight lining-nums">
        {formatPrice(amount)}
      </p>
      {status === "pending" ? (
        <div className="mt-8 flex flex-wrap gap-3">
          <Button disabled={isBusy} onClick={() => void handleDecide({ status: "approved" })}>
            Aprobar el pago
          </Button>
          <Button
            variant="secondary"
            disabled={isBusy}
            onClick={() => void handleDecide({ status: "rejected" })}
          >
            Rechazar el pago
          </Button>
        </div>
      ) : (
        <p className="mt-6 font-semibold">
          {status === "approved" ? "Este pago ya se aprobó." : "Este pago se rechazó."}
        </p>
      )}
      <ChangeMessages notice={null} problem={problem} />
      <div className="mt-4">
        <TextLink to={returnUrl}>
          {status === "pending" ? "Volver sin pagar" : "Volver a tu compra"}
        </TextLink>
      </div>
    </Panel>
  );
}

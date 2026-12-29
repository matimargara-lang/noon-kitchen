import type { FailedRefund } from "@noon-kitchen/contracts";
import { useLoaded } from "../api/use-loaded.js";
import { ChangeMessages } from "../ui/ChangeMessages.js";
import { formatPrice } from "../ui/format-price.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { PageTitle } from "../ui/PageTitle.js";
import { useChange } from "../ui/use-change.js";
import { FailedRefundList } from "./FailedRefundList.js";
import { fetchFailedRefunds, retryRefund } from "./refunds-api.js";

/** Reembolsos que el proveedor de pagos rechazó, para reintentarlos (RF-38). */
export function RefundsPage() {
  const { loaded, reload } = useLoaded(fetchFailedRefunds);
  const { notice, problem, isBusy, apply } = useChange();

  async function handleRetry({ id, amount }: FailedRefund): Promise<void> {
    await apply(
      async () => {
        await retryRefund(id);
        await reload();
      },
      `Listo: devolvimos ${formatPrice(amount)}.`,
    );
  }

  return (
    <>
      <title>Reembolsos · Noon Kitchen</title>
      <PageTitle>Reembolsos</PageTitle>
      <p className="mt-4 max-w-prose">
        Las devoluciones salen solas. Acá quedan las que el proveedor de pagos rechazó, casi siempre
        porque no había saldo en la cuenta.
      </p>
      <ChangeMessages notice={notice} problem={problem} />
      <div className="mt-8">
        <LoadedContent
          loaded={loaded}
          loadingText="Cargando reembolsos…"
          problemText="No pudimos traer los reembolsos."
          onRetry={reload}
        >
          {(refunds) => (
            <FailedRefundList
              refunds={refunds}
              isBusy={isBusy}
              onRetry={(refund) => void handleRetry(refund)}
            />
          )}
        </LoadedContent>
      </div>
    </>
  );
}

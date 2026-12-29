import { getShopDate, type FailedRefund } from "@noon-kitchen/contracts";
import { Button } from "../ui/Button.js";
import { formatLongDate, formatShortDate } from "../ui/format-date.js";
import { formatPrice } from "../ui/format-price.js";
import { SectionTitle } from "../ui/SectionTitle.js";

interface FailedRefundListProps {
  refunds: FailedRefund[];
  isBusy: boolean;
  onRetry: (refund: FailedRefund) => void;
}

export function FailedRefundList({ refunds, isBusy, onRetry }: FailedRefundListProps) {
  if (refunds.length === 0) return <p className="font-semibold">No hay nada para reintentar.</p>;
  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {refunds.map((refund) => {
        const amount = formatPrice(refund.amount);
        const cause = describeCause(refund);
        return (
          <li
            key={refund.id}
            className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-6"
          >
            <div className="min-w-0">
              <SectionTitle>{amount}</SectionTitle>
              <p className="mt-1">{cause}</p>
              <p className="mt-1 text-sm break-words text-muted">
                Se cobró el {formatShortDate(getShopDate(new Date(refund.paidAt)))}, con el número{" "}
                {refund.chargeId}
              </p>
            </div>
            <Button
              variant="secondary"
              disabled={isBusy}
              aria-label={`Reintentar la devolución de ${amount}: ${cause}`}
              onClick={() => onRetry(refund)}
            >
              Reintentar
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

function describeCause({ orderDate }: FailedRefund): string {
  return orderDate === null
    ? "Pago que llegó cuando el pedido ya había vencido"
    : `Pedido del ${formatLongDate(orderDate)}`;
}

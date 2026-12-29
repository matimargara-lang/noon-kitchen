import type { Dish } from "@noon-kitchen/contracts";
import { formatPrice } from "../ui/format-price.js";
import { parsePriceText } from "./price-text.js";
import type { DraftItem } from "./week-draft.js";

interface FixedItemProps {
  item: DraftItem;
  dish: Dish | undefined;
  /** `false` si se avisó que no se podía preparar. */
  isAvailable: boolean;
}

/** Un plato que ya no se puede cambiar, porque el día pasó o porque no está disponible. */
export function FixedItem({ item, dish, isAvailable }: FixedItemProps) {
  return (
    <li className="py-3 break-words">
      <p className="font-bold">{dish?.name ?? "Plato desconocido"}</p>
      <p className="text-sm text-muted">
        {formatPrice(parsePriceText(item.price))}, stock {item.stock}
      </p>
      {!isAvailable && <p className="text-sm font-semibold">No disponible: ya no se ofrece</p>}
    </li>
  );
}

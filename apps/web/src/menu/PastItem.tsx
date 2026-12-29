import type { Dish } from "@noon-kitchen/contracts";
import { formatPrice } from "../ui/format-price.js";
import { parsePriceText } from "./price-text.js";
import type { DraftItem } from "./week-draft.js";

/** Un plato de un día que ya pasó: solo para consultar. */
export function PastItem({ item, dish }: { item: DraftItem; dish: Dish | undefined }) {
  return (
    <li className="py-3 break-words">
      <p className="font-bold">{dish?.name ?? "Plato desconocido"}</p>
      <p className="text-sm text-muted">
        {formatPrice(parsePriceText(item.price))}, stock {item.stock}
      </p>
    </li>
  );
}

import type { OfferedDish } from "@noon-kitchen/contracts";
import { describeTags } from "../dishes/describe-tags.js";
import { formatPrice } from "../ui/format-price.js";

export function OfferedDishList({ dishes }: { dishes: OfferedDish[] }) {
  return (
    <ul className="divide-y divide-line/40">
      {dishes.map((dish) => (
        <li key={dish.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-4">
          <div className="min-w-0 flex-1 basis-64 break-words">
            <h3 className="font-semibold">{dish.name}</h3>
            <p>{dish.description}</p>
            <p className="mt-1 text-sm text-muted">{describeTags(dish.tags)}</p>
          </div>
          <div className="sm:text-right">
            <p className="font-semibold">{formatPrice(dish.price)}</p>
            <p className="text-sm text-muted">{describeAvailability(dish.available)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function describeAvailability(available: number): string {
  if (available === 0) return "Sin reservas disponibles";
  return available === 1 ? "Queda 1" : `Quedan ${available}`;
}

import type { OrderMeal } from "@noon-kitchen/contracts";

/** Lo que lleva un pedido, con la cantidad adelante. */
export function MealList({ meals }: { meals: OrderMeal[] }) {
  return (
    <ul className="space-y-1">
      {meals.map(({ name, quantity }) => (
        <li key={name} className="flex gap-2 break-words">
          <span className="min-w-6 font-bold tabular-nums">{quantity}</span>
          <span className="min-w-0">{name}</span>
        </li>
      ))}
    </ul>
  );
}

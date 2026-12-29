import type { CounterDish } from "@noon-kitchen/contracts";
import { formatPrice } from "../ui/format-price.js";
import { QuantityStepper } from "../ui/QuantityStepper.js";

interface SaleDishesProps {
  dishes: CounterDish[];
  /** Cantidad elegida de cada plato, por su id. */
  meals: ReadonlyMap<string, number>;
  onChange: (dailyDishId: string, quantity: number) => void;
}

/** Los platos de hoy, con las viandas que se pueden vender sin tocar las reservadas (RF-44). */
export function SaleDishes({ dishes, meals, onChange }: SaleDishesProps) {
  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {dishes.map(({ dailyDishId, name, price, available }) => {
        const quantity = meals.get(dailyDishId) ?? 0;
        return (
          <li
            key={dailyDishId}
            className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4"
          >
            <div className="min-w-0">
              <p className="text-lg font-bold break-words">{name}</p>
              <p className="text-muted">
                {formatPrice(price)}, {describeAvailable(available)}
              </p>
            </div>
            {(available > 0 || quantity > 0) && (
              <div className="ml-auto">
                <QuantityStepper
                  itemName={name}
                  quantity={quantity}
                  canAdd={quantity < available}
                  place="en la venta"
                  onChange={(newQuantity) => onChange(dailyDishId, newQuantity)}
                />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function describeAvailable(available: number): string {
  if (available === 0) return "sin viandas para vender";
  return available === 1 ? "queda 1 para vender" : `quedan ${available} para vender`;
}

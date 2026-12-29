import { MAX_MEALS_PER_ORDER } from "@noon-kitchen/contracts";
import { QuantityStepper } from "../ui/QuantityStepper.js";
import { countMeals } from "./cart.js";
import { useCart } from "./use-cart.js";

interface QuantityFieldProps {
  date: string;
  dish: { id: string; name: string; available: number };
  /** Para llevar el foco a otro lado si, al sacar el plato, también desaparece su renglón. */
  onRemoved?: () => void;
}

/** Agrega un plato al pedido o cambia cuántos se llevan. */
export function QuantityField({ date, dish, onRemoved }: QuantityFieldProps) {
  const { items, setQuantity } = useCart();
  const quantity = items.find((item) => item.dailyDishId === dish.id)?.quantity ?? 0;
  const isOrderFull = countMeals(items.filter((item) => item.date === date)) >= MAX_MEALS_PER_ORDER;

  return (
    <div>
      <QuantityStepper
        itemName={dish.name}
        quantity={quantity}
        canAdd={quantity < dish.available && !isOrderFull}
        place="en tu pedido"
        onChange={(newQuantity) => {
          setQuantity({ date, dailyDishId: dish.id, quantity: newQuantity });
          if (newQuantity === 0) onRemoved?.();
        }}
      />
      {isOrderFull && (
        <p className="mt-1 text-right text-sm text-muted">
          Hasta {MAX_MEALS_PER_ORDER} viandas por día.
        </p>
      )}
    </div>
  );
}

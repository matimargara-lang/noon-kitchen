import { MAX_MEALS_PER_ORDER } from "@noon-kitchen/contracts";
import { useRef } from "react";
import { Button } from "../ui/Button.js";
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
  const addRef = useRef<HTMLButtonElement>(null);
  const quantity = items.find((item) => item.dailyDishId === dish.id)?.quantity ?? 0;
  const isOrderFull = countMeals(items.filter((item) => item.date === date)) >= MAX_MEALS_PER_ORDER;
  const canAdd = quantity < dish.available && !isOrderFull;

  function change(newQuantity: number): void {
    // Al llegar a cero el botón que se tocó desaparece: el foco pasa al que queda.
    if (newQuantity === 0) addRef.current?.focus();
    setQuantity({ date, dailyDishId: dish.id, quantity: newQuantity });
    if (newQuantity === 0) onRemoved?.();
  }

  return (
    <div>
      <div className="flex items-center justify-end gap-1">
        {quantity > 0 && (
          <Button
            variant="icon"
            aria-label={`Sacar una vianda de ${dish.name}`}
            onClick={() => change(quantity - 1)}
          >
            <SignIcon path="M5 12h14" />
          </Button>
        )}
        <span
          role="status"
          className="min-w-6 text-center text-lg font-bold tabular-nums empty:hidden"
        >
          {quantity > 0 && (
            <>
              {quantity}
              <span className="sr-only"> de {dish.name} en tu pedido</span>
            </>
          )}
        </span>
        {/* Es el mismo botón aunque cambie de aspecto: quien usa teclado no pierde el foco. */}
        <Button
          ref={addRef}
          variant={quantity > 0 ? "icon" : "primary"}
          aria-label={quantity > 0 ? `Sumar una vianda de ${dish.name}` : `Agregar ${dish.name}`}
          aria-disabled={!canAdd}
          onClick={() => {
            if (canAdd) change(quantity + 1);
          }}
        >
          {quantity > 0 ? <SignIcon path="M5 12h14M12 5v14" /> : "Agregar"}
        </Button>
      </div>
      {isOrderFull && (
        <p className="mt-1 text-right text-sm text-muted">
          Hasta {MAX_MEALS_PER_ORDER} viandas por día.
        </p>
      )}
    </div>
  );
}

function SignIcon({ path }: { path: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5 fill-none stroke-current stroke-[2.5]"
      strokeLinecap="round"
    >
      <path d={path} />
    </svg>
  );
}

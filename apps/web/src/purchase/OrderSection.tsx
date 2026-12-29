import { getTotal, type PickupDay } from "@noon-kitchen/contracts";
import { DishPhoto } from "../dishes/DishPhoto.js";
import { formatLongDate } from "../ui/format-date.js";
import { formatPrice } from "../ui/format-price.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import type { CartOrder } from "./cart.js";
import { QuantityField } from "./QuantityField.js";
import { SlotPicker } from "./SlotPicker.js";

interface OrderSectionProps {
  order: CartOrder;
  pickupDay: PickupDay;
  slotName: string;
  hasSlotError: boolean;
  onSlotChange: () => void;
  onDishRemoved: () => void;
}

/** Lo elegido para un día: sus platos y su horario de retiro. */
export function OrderSection(props: OrderSectionProps) {
  const { order, pickupDay, slotName, hasSlotError, onSlotChange, onDishRemoved } = props;

  return (
    <section>
      <SectionTitle>{formatLongDate(order.date)}</SectionTitle>
      <ul className="mt-3 divide-y divide-rule border-y border-rule">
        {order.lines.map(({ dish, quantity }) => (
          <li key={dish.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
            {dish.photoId !== null && (
              <div className="w-16 shrink-0 sm:w-20">
                <DishPhoto photoId={dish.photoId} />
              </div>
            )}
            <div className="min-w-24 flex-1 break-words">
              <h3 className="font-bold">{dish.name}</h3>
              <p className="tabular-nums">
                {formatPrice(getTotal([{ price: dish.price, quantity }]))}
              </p>
              {quantity > dish.available && (
                <p className="font-semibold text-danger">{describeShortage(dish.available)}</p>
              )}
            </div>
            <div className="ml-auto">
              <QuantityField date={order.date} dish={dish} onRemoved={onDishRemoved} />
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-6">
        <SlotPicker
          date={order.date}
          pickupDay={pickupDay}
          name={slotName}
          hasError={hasSlotError}
          onChange={onSlotChange}
        />
      </div>
    </section>
  );
}

function describeShortage(available: number): string {
  if (available === 0) return "Se agotó. Sacalo para seguir.";
  return available === 1 ? "Queda 1. Bajá la cantidad." : `Quedan ${available}. Bajá la cantidad.`;
}

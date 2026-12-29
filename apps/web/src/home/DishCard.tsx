import type { OfferedDish } from "@noon-kitchen/contracts";
import { describeAllergens } from "../dishes/describe-tags.js";
import { DishPhoto } from "../dishes/DishPhoto.js";
import { QuantityField } from "../purchase/QuantityField.js";
import { formatPrice } from "../ui/format-price.js";

const LOW_AVAILABILITY = 3;

interface DishCardProps {
  dish: OfferedDish;
  date: string;
  /** Si se puede agregar al pedido: no después de las 11 del mismo día, ni si lo mira el equipo. */
  canOrder: boolean;
}

export function DishCard({ dish, date, canOrder }: DishCardProps) {
  const diets = dish.tags.filter((tag) => tag.type === "diet");

  return (
    <li className="flex flex-col break-words">
      {/* Un menú publicado antes de RN-37 puede tener platos sin foto: el hueco alinea las tarjetas. */}
      {dish.photoId === null ? (
        <div className="aspect-4/3 rounded-xl bg-quiet" />
      ) : (
        <DishPhoto photoId={dish.photoId} />
      )}
      <h3 className="mt-4 font-title text-[1.75rem] leading-tight font-extrabold tracking-tight">
        {dish.name}
      </h3>
      <p className="mt-2 text-muted">{dish.description}</p>
      {diets.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {diets.map((diet) => (
            <li
              key={diet.id}
              className="rounded-full bg-tag px-3 py-1 text-sm font-bold text-success"
            >
              {diet.name}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-[0.95rem] text-muted">{describeAllergens(dish.tags)}</p>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5">
        <div>
          <p className="text-2xl font-bold">{formatPrice(dish.price)}</p>
          <p
            className={`font-semibold ${dish.available > LOW_AVAILABILITY ? "text-success" : "text-danger"}`}
          >
            {describeAvailability(dish.available)}
          </p>
        </div>
        {canOrder && dish.available > 0 && <QuantityField date={date} dish={dish} />}
      </div>
    </li>
  );
}

function describeAvailability(available: number): string {
  if (available === 0) return "Sin reservas disponibles";
  return available === 1 ? "Queda 1" : `Quedan ${available}`;
}

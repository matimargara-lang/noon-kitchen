import type { OfferedDish } from "@noon-kitchen/contracts";
import { describeAllergens } from "../dishes/describe-tags.js";
import { formatPrice } from "../ui/format-price.js";

const LOW_AVAILABILITY = 3;

export function DishCard({ dish }: { dish: OfferedDish }) {
  const diets = dish.tags.filter((tag) => tag.type === "diet");

  return (
    <li className="flex flex-col border-t-2 border-ink pt-5 break-words">
      <h3 className="font-title text-[1.75rem] leading-tight font-extrabold tracking-tight">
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
      <div className="mt-auto pt-5">
        <p className="text-2xl font-bold">{formatPrice(dish.price)}</p>
        <p
          className={`font-semibold ${dish.available > LOW_AVAILABILITY ? "text-success" : "text-danger"}`}
        >
          {describeAvailability(dish.available)}
        </p>
      </div>
    </li>
  );
}

function describeAvailability(available: number): string {
  if (available === 0) return "Sin reservas disponibles";
  return available === 1 ? "Queda 1" : `Quedan ${available}`;
}

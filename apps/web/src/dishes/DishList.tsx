import type { Dish } from "@noon-kitchen/contracts";

const ACTION_STYLE = "min-h-11 font-medium text-brand underline disabled:opacity-70";

interface DishListProps {
  dishes: Dish[];
  isBusy: boolean;
  onEdit: (dish: Dish) => void;
  onToggleActive: (dish: Dish) => void;
}

export function DishList({ dishes, isBusy, onEdit, onToggleActive }: DishListProps) {
  return (
    <ul className="divide-y divide-line/40">
      {dishes.map((dish) => (
        <li key={dish.id} className="flex flex-wrap items-start justify-between gap-x-6 py-4">
          <div className="min-w-0 flex-1 basis-64 break-words">
            <h3 className="font-semibold">{dish.name}</h3>
            <p>{dish.description}</p>
            <p className="mt-1 text-sm text-muted">{describeTags(dish)}</p>
          </div>
          <div className="flex gap-5">
            <button
              type="button"
              onClick={() => onEdit(dish)}
              aria-label={`Editar ${dish.name}`}
              className={ACTION_STYLE}
            >
              Editar
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onToggleActive(dish)}
              aria-label={`${dish.isActive ? "Dar de baja" : "Volver a ofrecer"} ${dish.name}`}
              className={ACTION_STYLE}
            >
              {dish.isActive ? "Dar de baja" : "Volver a ofrecer"}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function describeTags({ tags }: Dish): string {
  const allergens = tags.filter((tag) => tag.type === "allergen").map((tag) => tag.name);
  const diets = tags.filter((tag) => tag.type === "diet").map((tag) => tag.name);
  const allergensText =
    allergens.length > 0 ? `Contiene: ${allergens.join(", ")}` : "No contiene alérgenos";
  return [allergensText, ...diets].join(" · ");
}

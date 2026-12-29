import type { Dish } from "@noon-kitchen/contracts";
import { Button } from "../ui/Button.js";
import { describeTags } from "./describe-tags.js";

interface DishListProps {
  dishes: Dish[];
  isBusy: boolean;
  onEdit: (dish: Dish) => void;
  onToggleActive: (dish: Dish) => void;
}

export function DishList({ dishes, isBusy, onEdit, onToggleActive }: DishListProps) {
  return (
    <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
      {dishes.map((dish) => (
        <li key={dish.id} className="flex flex-col justify-between border-t border-rule py-4">
          <div className="break-words">
            <h3 className="font-bold">{dish.name}</h3>
            <p>{dish.description}</p>
            <p className="mt-1 text-sm text-muted">{describeTags(dish.tags)}</p>
          </div>
          <div className="flex gap-5">
            <Button variant="text" onClick={() => onEdit(dish)} aria-label={`Editar ${dish.name}`}>
              Editar
            </Button>
            <Button
              variant="text"
              disabled={isBusy}
              onClick={() => onToggleActive(dish)}
              aria-label={`${dish.isActive ? "Dar de baja" : "Volver a ofrecer"} ${dish.name}`}
            >
              {dish.isActive ? "Dar de baja" : "Volver a ofrecer"}
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

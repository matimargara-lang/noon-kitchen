import type { Dish } from "@noon-kitchen/contracts";
import { Button } from "../ui/Button.js";
import { DishPhoto } from "./DishPhoto.js";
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
        <li key={dish.id} className="flex gap-4 border-t border-rule py-4">
          <div className="w-24 shrink-0">
            {dish.photoId === null ? (
              <p className="grid aspect-4/3 place-items-center rounded-xl border border-dashed border-line p-1 text-center text-sm font-semibold text-danger">
                Falta la foto
              </p>
            ) : (
              <DishPhoto photoId={dish.photoId} />
            )}
          </div>
          <div className="flex min-w-0 grow flex-col justify-between">
            <div className="break-words">
              <h3 className="font-bold">{dish.name}</h3>
              <p>{dish.description}</p>
              <p className="mt-1 text-sm text-muted">{describeTags(dish.tags)}</p>
            </div>
            <div className="flex flex-wrap gap-x-5">
              <Button
                variant="text"
                onClick={() => onEdit(dish)}
                aria-label={`Editar ${dish.name}`}
              >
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
          </div>
        </li>
      ))}
    </ul>
  );
}

import type { DishToPrepare } from "@noon-kitchen/contracts";

/** Cuánto preparar de cada plato en el día (RF-50). El número se lee de lejos, con las manos ocupadas. */
export function DishTotals({ dishes }: { dishes: DishToPrepare[] }) {
  return (
    <ul className="grid gap-x-10 border-y border-rule sm:grid-cols-2 lg:grid-cols-3">
      {dishes.map(({ name, reserved, forCounter }) => (
        <li key={name} className="flex items-center gap-4 py-4">
          <span className="min-w-14 font-title text-5xl font-extrabold lining-nums">
            {reserved + forCounter}
          </span>
          <span className="min-w-0">
            <span className="block text-lg leading-tight font-bold break-words">{name}</span>
            <span className="text-sm text-muted">
              {reserved} para pedidos y {forCounter} para el mostrador
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

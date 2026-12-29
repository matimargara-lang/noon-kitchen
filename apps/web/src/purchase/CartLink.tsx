import { NavLink } from "react-router";
import { countMeals, describeMeals } from "./cart.js";
import { useCanOrder } from "./use-can-order.js";
import { useCart } from "./use-cart.js";

/** Acceso al pedido desde la barra, con la cantidad de viandas elegidas. */
export function CartLink() {
  const { items } = useCart();
  const count = countMeals(items);
  if (!useCanOrder()) return null;

  return (
    <NavLink
      to="/compra"
      viewTransition
      aria-label={`Mi pedido: ${count === 0 ? "vacío" : describeMeals(count)}`}
      className="flex min-h-11 items-center gap-2 rounded-2xl bg-gold px-3 font-bold whitespace-nowrap text-ink hover:bg-sun"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-5 fill-none stroke-current stroke-2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 7h16l1 14H3L4 7ZM8 10V6a4 4 0 0 1 8 0v4" />
      </svg>
      <span className="hidden sm:inline">Mi pedido</span>
      {count > 0 && <span className="tabular-nums">{count}</span>}
    </NavLink>
  );
}

import { NavLink } from "react-router";
import { BAR_ITEM_STYLE } from "./bar-item-style.js";

const ADMIN_LINKS = [
  { to: "/admin/menu", label: "Menú" },
  { to: "/admin/platos", label: "Platos" },
  { to: "/admin/calendario", label: "Calendario" },
  { to: "/admin/usuarios", label: "Equipo" },
];

/** Pantallas del administrador. */
export function AdminLinks() {
  return ADMIN_LINKS.map(({ to, label }) => (
    <NavLink key={to} to={to} className={BAR_ITEM_STYLE}>
      {label}
    </NavLink>
  ));
}

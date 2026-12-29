import type { Role } from "@noon-kitchen/contracts";
import { NavLink } from "react-router";
import { BAR_ITEM_STYLE } from "./bar-item-style.js";

interface StaffLink {
  to: string;
  /** Si se marca solo en esa dirección, y no en las que empiezan igual. */
  end?: boolean;
  label: string;
}

/** Pantallas de cada rol del local. */
export const STAFF_LINKS: Partial<Record<Role, StaffLink[]>> = {
  admin: [
    { to: "/admin/menu", label: "Menú" },
    { to: "/admin/local", label: "Local" },
    { to: "/admin/reembolsos", label: "Reembolsos" },
  ],
  kitchen: [{ to: "/cocina", label: "Producción" }],
  counter: [
    { to: "/mostrador", label: "Retiros", end: true },
    { to: "/mostrador/venta", label: "Venta" },
  ],
};

/** Enlaces de la barra para el equipo. */
export function StaffLinks({ links }: { links: StaffLink[] }) {
  return links.map(({ to, label, end }) => (
    <NavLink key={to} to={to} end={end} viewTransition className={BAR_ITEM_STYLE}>
      {label}
    </NavLink>
  ));
}

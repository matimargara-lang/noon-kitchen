import type { Role } from "@noon-kitchen/contracts";
import { NavLink } from "react-router";
import { BAR_ITEM_STYLE } from "./bar-item-style.js";

interface StaffLink {
  to: string;
  label: string;
}

/** Pantallas de cada rol del local. La cocina todavía no tiene la suya. */
export const STAFF_LINKS: Partial<Record<Role, StaffLink[]>> = {
  admin: [
    { to: "/admin/menu", label: "Menú" },
    { to: "/admin/local", label: "Local" },
  ],
  counter: [{ to: "/mostrador", label: "Retiros" }],
};

/** Enlaces de la barra para el equipo. */
export function StaffLinks({ links }: { links: StaffLink[] }) {
  return links.map(({ to, label }) => (
    <NavLink key={to} to={to} viewTransition className={BAR_ITEM_STYLE}>
      {label}
    </NavLink>
  ));
}

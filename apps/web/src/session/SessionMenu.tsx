import { useId, useState } from "react";
import { Link, NavLink } from "react-router";
import { UserError } from "../api/send-json.js";
import { signOut } from "./session-api.js";
import { useSession } from "./session-context.js";

const ADMIN_LINKS = [
  { to: "/admin/menu", label: "Menú" },
  { to: "/admin/platos", label: "Platos" },
  { to: "/admin/calendario", label: "Calendario" },
  { to: "/admin/usuarios", label: "Equipo" },
];

const ITEM_STYLE =
  "min-h-11 content-center rounded-2xl px-3 text-left font-semibold whitespace-nowrap hover:bg-tray-light aria-[current=page]:text-gold";

/** Parte de la barra que cambia según haya o no una sesión iniciada. */
export function SessionMenu() {
  const { session, refresh } = useSession();
  const panelId = useId();
  const [problem, setProblem] = useState<string | null>(null);

  async function handleSignOut(): Promise<void> {
    setProblem(null);
    try {
      await signOut();
      await refresh();
    } catch (error: unknown) {
      if (!(error instanceof UserError)) throw error;
      setProblem("No pudimos cerrar la sesión. Probá de nuevo.");
    }
  }

  if (session.status === "signed-out") {
    return (
      <Link to="/ingresar" className={ITEM_STYLE}>
        {/* En un celular angosto el texto no entra al lado de la marca: queda para lectores de pantalla. */}
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-6 fill-none stroke-current stroke-2 sm:hidden"
          strokeLinecap="round"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-5 4-7 8-7s8 2 8 7" />
        </svg>
        <span className="max-sm:sr-only">Iniciar sesión</span>
      </Link>
    );
  }
  if (session.status !== "signed-in") return null;

  return (
    <>
      <button
        type="button"
        popoverTarget={panelId}
        aria-label="Más opciones"
        className="grid size-11 place-items-center rounded-2xl hover:bg-tray-light lg:hidden"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 stroke-current stroke-2">
          <path d="M4 8h16M4 16h16" strokeLinecap="round" />
        </svg>
      </button>
      {/* En pantallas chicas es un popover: el navegador lo cierra con Escape o al tocar afuera. */}
      <div
        id={panelId}
        popover="auto"
        onClick={(event) => event.currentTarget.hidePopover()}
        className="fixed inset-x-[4.5%] top-22 w-auto flex-col rounded-3xl bg-tray p-3 text-page shadow-xl open:flex lg:static lg:flex lg:flex-row lg:items-center lg:overflow-visible lg:p-0 lg:shadow-none"
      >
        <span className="max-w-full truncate px-3 py-2 text-page/80 lg:order-1 lg:max-w-40">
          {session.user.name}
        </span>
        {session.user.role === "admin" &&
          ADMIN_LINKS.map(({ to, label }) => (
            <NavLink key={to} to={to} className={ITEM_STYLE}>
              {label}
            </NavLink>
          ))}
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className={`${ITEM_STYLE} lg:order-2`}
        >
          Cerrar sesión
        </button>
      </div>
      <p
        role="alert"
        className="absolute top-full right-0 mt-2 rounded-2xl bg-white px-4 py-3 font-semibold text-danger shadow-lg empty:hidden"
      >
        {problem}
      </p>
    </>
  );
}

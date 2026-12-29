import { useId, useState } from "react";
import { NavLink } from "react-router";
import { UserError } from "../api/send-json.js";
import { signOut, type CurrentUser } from "../session/session-api.js";
import { useSession } from "../session/session-context.js";
import { BAR_ITEM_STYLE } from "./bar-item-style.js";
import { closeAfterNavigating } from "./close-after-navigating.js";

/**
 * Opciones de la cuenta. En pantallas grandes se abren con el nombre de la persona; en las chicas
 * ya están a la vista, porque la barra entera es un menú.
 */
export function AccountMenu({ user }: { user: CurrentUser }) {
  const { refresh } = useSession();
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

  return (
    <div className="group">
      <button
        type="button"
        popoverTarget={panelId}
        className={`hidden items-center gap-2 lg:flex ${BAR_ITEM_STYLE}`}
      >
        <span className="sr-only">Cuenta de </span>
        <span className="max-w-48 truncate">{user.name}</span>
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-4 shrink-0 fill-none stroke-current stroke-3 group-has-[:popover-open]:rotate-180"
        >
          <path d="m5 9 7 7 7-7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <p className="truncate px-3 py-2 text-page/80 lg:hidden">{user.name}</p>
      <div
        id={panelId}
        popover="auto"
        onClick={closeAfterNavigating}
        className="static left-auto flex w-auto flex-col bg-transparent text-page lg:below-button lg:fixed lg:right-[4.5%] lg:hidden lg:w-56 lg:rounded-3xl lg:bg-tray lg:p-3 lg:shadow-xl lg:open:flex lg:supports-[right:anchor(right)]:right-[anchor(right)]"
      >
        {user.role === "customer" && (
          <NavLink to="/mis-pedidos" viewTransition className={BAR_ITEM_STYLE}>
            Mis pedidos
          </NavLink>
        )}
        <button type="button" onClick={() => void handleSignOut()} className={BAR_ITEM_STYLE}>
          Cerrar sesión
        </button>
        <p
          role="alert"
          className="m-2 rounded-2xl bg-white px-4 py-3 font-semibold text-danger empty:hidden"
        >
          {problem}
        </p>
      </div>
    </div>
  );
}

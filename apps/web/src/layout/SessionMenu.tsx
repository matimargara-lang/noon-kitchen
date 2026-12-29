import { useState } from "react";
import { Link } from "react-router";
import { UserError } from "../api/send-json.js";
import { signOut } from "../session/session-api.js";
import { useSession } from "../session/session-context.js";
import { BAR_ITEM_STYLE } from "./bar-item-style.js";

/** Parte de la barra que cambia según haya o no una sesión iniciada. */
export function SessionMenu() {
  const { session, refresh } = useSession();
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
      <Link to="/ingresar" viewTransition className={BAR_ITEM_STYLE}>
        Iniciar sesión
      </Link>
    );
  }
  if (session.status !== "signed-in") return null;

  return (
    <>
      <span className="max-w-full truncate px-3 py-2 text-page/80 lg:max-w-40">
        {session.user.name}
      </span>
      <button type="button" onClick={() => void handleSignOut()} className={BAR_ITEM_STYLE}>
        Cerrar sesión
      </button>
      <p
        role="alert"
        className="m-2 rounded-2xl bg-white px-4 py-3 font-semibold text-danger empty:hidden lg:absolute lg:top-full lg:right-0 lg:m-0 lg:mt-2 lg:shadow-lg"
      >
        {problem}
      </p>
    </>
  );
}

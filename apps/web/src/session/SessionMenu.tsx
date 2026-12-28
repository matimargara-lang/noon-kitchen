import { useState } from "react";
import { Link } from "react-router";
import { UserError } from "../api/send-json.js";
import { signOut } from "./session-api.js";
import { useSession } from "./session-context.js";

const ACTION_STYLE = "min-h-11 content-center font-medium text-brand underline";

/** Parte del encabezado que cambia según haya o no una sesión iniciada. */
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
      <Link to="/ingresar" className={ACTION_STYLE}>
        Iniciar sesión
      </Link>
    );
  }
  if (session.status !== "signed-in") return null;

  return (
    <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-4">
      {session.user.role === "admin" && (
        <>
          <Link to="/admin/menu" className={ACTION_STYLE}>
            Menú
          </Link>
          <Link to="/admin/platos" className={ACTION_STYLE}>
            Platos
          </Link>
          <Link to="/admin/calendario" className={ACTION_STYLE}>
            Calendario
          </Link>
          <Link to="/admin/usuarios" className={ACTION_STYLE}>
            Equipo
          </Link>
        </>
      )}
      <span className="max-w-40 truncate">{session.user.name}</span>
      <button type="button" onClick={() => void handleSignOut()} className={ACTION_STYLE}>
        Cerrar sesión
      </button>
      <p role="alert" className="text-sm text-danger empty:hidden">
        {problem}
      </p>
    </div>
  );
}

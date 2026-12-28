import type { Role } from "@noon-kitchen/contracts";
import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { useSession } from "./session-context.js";

/**
 * Muestra una pantalla solo a quien tiene ese rol. Es para orientar a la persona:
 * lo que protege los datos es el guard de la API.
 */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { session } = useSession();

  switch (session.status) {
    case "loading":
      return <p role="status">Cargando…</p>;
    case "unreachable":
      return <p role="alert">No pudimos conectarnos. Probá de nuevo en unos minutos.</p>;
    case "signed-out":
      return <Navigate to="/ingresar" replace />;
    case "signed-in":
      return session.user.role === role ? (
        children
      ) : (
        <>
          <title>Pantalla no disponible · Noon Kitchen</title>
          <p role="alert">Esta pantalla no está disponible para tu cuenta.</p>
        </>
      );
  }
}

import type { Role } from "@noon-kitchen/contracts";
import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { MessagePage } from "../ui/MessagePage.js";
import { TextLink } from "../ui/TextLink.js";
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
      return (
        <MessagePage title="No pudimos conectarnos">
          <p>Probá de nuevo en unos minutos.</p>
        </MessagePage>
      );
    case "signed-out":
      return <Navigate to="/ingresar" replace />;
    case "signed-in":
      return session.user.role === role ? (
        children
      ) : (
        <MessagePage title="Pantalla no disponible">
          <p>Es solo para el equipo del local.</p>
          <TextLink to="/">Volver al inicio</TextLink>
        </MessagePage>
      );
  }
}

import { Link } from "react-router";
import { useSession } from "../session/session-context.js";
import { AccountMenu } from "./AccountMenu.js";
import { BAR_ITEM_STYLE } from "./bar-item-style.js";

/** Parte de la barra que cambia según haya o no una sesión iniciada. */
export function SessionMenu() {
  const { session } = useSession();

  if (session.status === "signed-out") {
    return (
      <Link to="/ingresar" viewTransition className={BAR_ITEM_STYLE}>
        Iniciar sesión
      </Link>
    );
  }
  return session.status === "signed-in" ? <AccountMenu user={session.user} /> : null;
}

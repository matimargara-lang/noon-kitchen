import { Navigate } from "react-router";
import { AccountForm, type AccountFormProps } from "./AccountForm.js";
import { useSession } from "./session-context.js";

/** Pantallas para entrar o registrarse. Quien ya inició sesión vuelve al inicio. */
export function AccountPage(props: AccountFormProps) {
  const { session } = useSession();
  if (session.status === "loading") return <p role="status">Cargando…</p>;
  if (session.status === "signed-in") return <Navigate to="/" replace />;

  return <AccountForm {...props} />;
}

import { Navigate } from "react-router";
import { AccountForm, type AccountFormProps } from "./AccountForm.js";
import { useSession } from "./session-context.js";
import { useReturnPath } from "./use-return-path.js";

/** Pantallas para entrar o registrarse. Quien ya inició sesión sigue adonde iba. */
export function AccountPage(props: AccountFormProps) {
  const { session } = useSession();
  const returnPath = useReturnPath();
  if (session.status === "loading") return <p role="status">Cargando…</p>;
  if (session.status === "signed-in") return <Navigate to={returnPath} replace />;

  return <AccountForm {...props} />;
}

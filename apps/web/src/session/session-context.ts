import { createContext, useContext } from "react";
import type { CurrentUser } from "./session-api.js";

export type Session =
  | { status: "loading" }
  | { status: "signed-in"; user: CurrentUser }
  | { status: "signed-out" }
  | { status: "unreachable" };

export interface SessionContextValue {
  session: Session;
  /** Vuelve a preguntarle a la API quién inició sesión. */
  refresh: () => Promise<void>;
}

export const SessionContext = createContext<SessionContextValue | null>(null);

/** Quién está usando la web, desde cualquier componente. */
export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession se usa dentro de <SessionProvider>.");
  return value;
}

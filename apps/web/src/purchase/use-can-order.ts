import { useSession } from "../session/session-context.js";

/** Si se le ofrece comprar: a los clientes y a quien todavía no inició sesión, no al equipo. */
export function useCanOrder(): boolean {
  const { session } = useSession();
  if (session.status === "loading") return false;
  return session.status !== "signed-in" || session.user.role === "customer";
}

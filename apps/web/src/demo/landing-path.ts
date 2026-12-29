import type { DemoRole } from "@noon-kitchen/contracts";

const ADMIN_PATHS = "/admin/";

/** Adónde ir al entrar: a la pantalla que se quería ver, si es de ese rol, o a la principal. */
export function getLandingPath(role: DemoRole, returnTo: string): string {
  const isAdminPath = returnTo.startsWith(ADMIN_PATHS);
  if (role === "admin") return isAdminPath ? returnTo : "/admin/menu";
  return isAdminPath ? "/" : returnTo;
}

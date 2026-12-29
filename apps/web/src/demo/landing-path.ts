import type { DemoRole } from "@noon-kitchen/contracts";

/** Pantallas de cada rol del local: cómo empieza su dirección y cuál es la principal. */
const STAFF_AREAS = [
  { role: "admin", prefix: "/admin/", home: "/admin/menu" },
  { role: "kitchen", prefix: "/cocina", home: "/cocina" },
  { role: "counter", prefix: "/mostrador", home: "/mostrador" },
] as const;

/** Adónde ir al entrar: a la pantalla que se quería ver, si es de ese rol, o a la principal. */
export function getLandingPath(role: DemoRole, returnTo: string): string {
  const pathOwner = STAFF_AREAS.find(({ prefix }) => returnTo.startsWith(prefix))?.role;
  if ((pathOwner ?? "customer") === role) return returnTo;
  return STAFF_AREAS.find((area) => area.role === role)?.home ?? "/";
}

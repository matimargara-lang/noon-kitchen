import type { Role } from "@noon-kitchen/contracts";
import { SetMetadata } from "@nestjs/common";

/** Quién puede usar una ruta: cualquiera, solo las tareas programadas, o solo algunos roles. */
export type Access = "public" | "scheduler" | readonly Role[];

export const ACCESS_KEY = "access";

/** La ruta se puede usar sin iniciar sesión. */
export const Public = () => SetMetadata<string, Access>(ACCESS_KEY, "public");

/** La ruta es una tarea: solo la llama quien tiene la clave, nunca una persona. */
export const SchedulerOnly = () => SetMetadata<string, Access>(ACCESS_KEY, "scheduler");

/** La ruta solo la pueden usar estos roles: `@AllowRoles("admin")`. */
export const AllowRoles = (...roles: [Role, ...Role[]]) =>
  SetMetadata<string, Access>(ACCESS_KEY, roles);

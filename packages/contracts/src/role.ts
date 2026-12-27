import { z } from "zod";

/** Quién usa la aplicación (ERS 2.2): cliente, mostrador, cocina o administrador. */
export const ROLES = ["customer", "counter", "kitchen", "admin"] as const;

export const roleSchema = z.enum(ROLES);

export type Role = z.infer<typeof roleSchema>;

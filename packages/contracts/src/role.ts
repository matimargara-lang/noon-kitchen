import { z } from "zod";

/** Quién usa la aplicación (ERS 2.2): cliente, mostrador, cocina o administrador. */
export const roleSchema = z.enum(["customer", "counter", "kitchen", "admin"]);

export type Role = z.infer<typeof roleSchema>;

import { z } from "zod";

/** Roles con los que se puede probar la demo. Mostrador y cocina se suman con sus pantallas (fase 4). */
export const DEMO_ROLES = ["customer", "admin"] as const;

export type DemoRole = (typeof DEMO_ROLES)[number];

/** Con qué rol entrar a la demo, sin registrarse (RF-80). */
export const demoEntrySchema = z.object({ role: z.enum(DEMO_ROLES) });

export type DemoEntry = z.infer<typeof demoEntrySchema>;

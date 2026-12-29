import { z } from "zod";

/** Roles con los que se puede probar la demo, en el orden en que pasa un pedido por ellos. */
export const DEMO_ROLES = ["customer", "kitchen", "counter", "admin"] as const;

export type DemoRole = (typeof DEMO_ROLES)[number];

/** Con qué rol entrar a la demo, sin registrarse (RF-80). */
export const demoEntrySchema = z.object({ role: z.enum(DEMO_ROLES) });

export type DemoEntry = z.infer<typeof demoEntrySchema>;

/** Un email que se habría enviado (RF-83). */
export const demoEmailSchema = z.object({
  id: z.uuid(),
  subject: z.string(),
  body: z.string(),
  sentAt: z.iso.datetime(),
});

export type DemoEmail = z.infer<typeof demoEmailSchema>;

/** Una de las compras simultáneas de la prueba. */
const concurrencyAttemptSchema = z.object({
  /** Número de la persona, de 1 a 20. */
  buyer: z.int().min(1),
  /** Si se llevó la vianda y quedó pagada. */
  isConfirmed: z.boolean(),
  /** Cuánto tardó en saber si la consiguió. */
  milliseconds: z.int().min(0),
});

export type ConcurrencyAttempt = z.infer<typeof concurrencyAttemptSchema>;

/** Cómo salió la prueba de compras simultáneas (RF-84), en el orden en que tuvieron respuesta. */
export const concurrencyResultSchema = z.object({
  dishName: z.string(),
  attempts: z.array(concurrencyAttemptSchema),
});

export type ConcurrencyResult = z.infer<typeof concurrencyResultSchema>;

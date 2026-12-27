import { z } from "zod";

/** Estado de la aplicación: lo que responde `GET /api/health`. */
export const healthStatusSchema = z.object({
  status: z.enum(["ok", "database_down"]),
  name: z.string(),
});

export type HealthStatus = z.infer<typeof healthStatusSchema>;

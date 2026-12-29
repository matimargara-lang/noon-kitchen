import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // Nombre propio y no PORT: la web y la API corren juntas, y con PORT podrían pelear por el mismo puerto.
  API_PORT: z.coerce.number().int().positive().default(3000),
  /** Dirección que se ve en el navegador. Better Auth rechaza los pedidos que vienen de otra. */
  WEB_URL: z.url({ protocol: /^https?$/ }).default("http://localhost:5173"),
  /** Clave con la que se firman las cookies de sesión. */
  BETTER_AUTH_SECRET: z.string().min(32),
  /**
   * Con `true`, cualquiera entra como administrador sin contraseña: es para probar con datos
   * ficticios. La web lee la misma variable al compilarse.
   */
  DEMO_MODE: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

/** Configuración de la aplicación, ya validada. */
export type Env = z.infer<typeof envSchema>;

/** Lee las variables de entorno. Si falta una o está mal, la aplicación no arranca. */
export function readEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    // Se nombran las variables, nunca sus valores: pueden ser claves.
    const names = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Variables de entorno faltantes o inválidas: ${names}. Mirá .env.example.`);
  }
  return result.data;
}

import { z } from "zod";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

/** Datos para crear una cuenta. No incluye el rol: lo decide el servidor, nunca quien se registra. */
export const newAccountSchema = z.object({
  name: z.string().trim().min(1, "Escribí el nombre."),
  // En minúsculas, para que Ana@mail.com y ana@mail.com sean la misma cuenta.
  email: z.string().trim().toLowerCase().pipe(z.email("Escribí un email válido.")),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `La contraseña necesita al menos ${MIN_PASSWORD_LENGTH} caracteres.`)
    .max(MAX_PASSWORD_LENGTH, `La contraseña admite hasta ${MAX_PASSWORD_LENGTH} caracteres.`),
});

export type NewAccount = z.infer<typeof newAccountSchema>;

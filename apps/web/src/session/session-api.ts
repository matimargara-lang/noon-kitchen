import { roleSchema, type NewAccount } from "@noon-kitchen/contracts";
import { z } from "zod";
import { sendJson } from "../api/send-json.js";

const sessionSchema = z
  .object({ user: z.object({ name: z.string(), email: z.string(), role: roleSchema }) })
  .nullable();

/** La persona que inició sesión, como la ve la web. */
export type CurrentUser = NonNullable<z.infer<typeof sessionSchema>>["user"];

/** Pregunta quién inició sesión. De paso, renueva la cookie si hace falta. */
export async function fetchCurrentUser(signal?: AbortSignal): Promise<CurrentUser | null> {
  const response = await fetch("/api/auth/get-session", { signal });
  const session = sessionSchema.parse(await response.json());
  return session?.user ?? null;
}

/** Crea una cuenta de cliente y deja la sesión iniciada. */
export async function signUp(account: NewAccount): Promise<void> {
  await sendJson({
    method: "POST",
    path: "auth/sign-up/email",
    body: account,
    messages: { 422: "Ya existe una cuenta con ese email. Probá iniciar sesión." },
  });
}

export async function signIn(credentials: { email: string; password: string }): Promise<void> {
  await sendJson({
    method: "POST",
    path: "auth/sign-in/email",
    body: credentials,
    // El mismo mensaje para los dos casos: si no, cualquiera podría averiguar quién tiene cuenta.
    messages: { 401: "El email o la contraseña no son correctos." },
  });
}

export async function signOut(): Promise<void> {
  await sendJson({ method: "POST", path: "auth/sign-out", body: {} });
}

/** Guarda la contraseña elegida desde un enlace recibido por email. */
export async function choosePassword(token: string, password: string): Promise<void> {
  await sendJson({
    method: "POST",
    path: "auth/reset-password",
    body: { token, newPassword: password },
    messages: { 400: "Este enlace venció o ya se usó. Pedí uno nuevo." },
  });
}

/** Pide un enlace para cambiar la contraseña. La respuesta es la misma aunque el email no tenga cuenta. */
export async function requestPasswordLink(email: string): Promise<void> {
  await sendJson({ method: "POST", path: "auth/request-password-reset", body: { email } });
}

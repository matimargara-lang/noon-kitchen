import { roleSchema, type NewAccount } from "@noon-kitchen/contracts";
import { z } from "zod";

const CONNECTION_PROBLEM = "No pudimos conectarnos. Probá de nuevo en unos minutos.";

const sessionSchema = z
  .object({ user: z.object({ name: z.string(), email: z.string(), role: roleSchema }) })
  .nullable();

/** La persona que inició sesión, como la ve la web. */
export type CurrentUser = NonNullable<z.infer<typeof sessionSchema>>["user"];

/** Un problema que se le puede explicar a la persona: `message` se muestra tal cual. */
export class AccountError extends Error {
  override name = "AccountError";
}

/** Pregunta quién inició sesión. De paso, renueva la cookie si hace falta. */
export async function fetchCurrentUser(signal?: AbortSignal): Promise<CurrentUser | null> {
  const response = await fetch("/api/auth/get-session", { signal });
  const session = sessionSchema.parse(await response.json());
  return session?.user ?? null;
}

/** Crea una cuenta de cliente y deja la sesión iniciada. */
export async function signUp(account: NewAccount): Promise<void> {
  await post("sign-up/email", account, {
    422: "Ya existe una cuenta con ese email. Probá iniciar sesión.",
  });
}

export async function signIn(credentials: { email: string; password: string }): Promise<void> {
  // El mismo mensaje para los dos casos: si no, cualquiera podría averiguar quién tiene cuenta.
  await post("sign-in/email", credentials, {
    401: "El email o la contraseña no son correctos.",
  });
}

export async function signOut(): Promise<void> {
  await post("sign-out", {}, {});
}

async function post(
  path: string,
  body: object,
  messageByStatus: Record<number, string>,
): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (error: unknown) {
    throw new AccountError(CONNECTION_PROBLEM, { cause: error });
  }
  if (response.ok) return;
  if (response.status === 429) {
    throw new AccountError("Hubo demasiados intentos. Esperá un minuto y probá de nuevo.");
  }
  throw new AccountError(messageByStatus[response.status] ?? CONNECTION_PROBLEM);
}

import { z } from "zod";

const CONNECTION_PROBLEM = "No pudimos conectarnos. Probá de nuevo en unos minutos.";

/** Un choque con el estado actual, como publicar un menú vacío: la API explica qué pasó. */
const conflictSchema = z.object({ message: z.string() });

const COMMON_MESSAGES: Record<number, string> = {
  401: "Tu sesión terminó. Iniciá sesión de nuevo.",
  403: "No tenés permiso para hacer esto.",
  429: "Hubo demasiados intentos. Esperá un minuto y probá de nuevo.",
};

/** Un problema que se le puede explicar a la persona: `message` se muestra tal cual. */
export class UserError extends Error {
  override name = "UserError";
}

interface SendOptions {
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  body?: object;
  /** Mensajes propios de este pedido, según el código de la respuesta. */
  messages?: Record<number, string>;
}

/** Manda un cambio a la API. Si no sale bien, lanza un `UserError` con un mensaje para mostrar. */
export async function sendJson(options: SendOptions): Promise<void> {
  await send(options);
}

/** Como `sendJson`, para lo que devuelve algo: un cambio, o una búsqueda que puede no encontrar nada. */
export async function sendAndRead<Data>(
  options: SendOptions,
  schema: z.ZodType<Data>,
): Promise<Data> {
  const response = await send(options);
  return schema.parse(await response.json());
}

async function send({ method, path, body, messages }: SendOptions): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: { "content-type": "application/json" },
      // `fetch` no admite que un GET lleve datos.
      body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
    });
  } catch (error: unknown) {
    throw new UserError(CONNECTION_PROBLEM, { cause: error });
  }
  if (response.ok) return response;
  const { status } = response;
  if (status === 409) {
    const conflict = conflictSchema.safeParse(await response.json().catch(() => null));
    if (conflict.success) throw new UserError(conflict.data.message);
  }
  throw new UserError(messages?.[status] ?? COMMON_MESSAGES[status] ?? CONNECTION_PROBLEM);
}

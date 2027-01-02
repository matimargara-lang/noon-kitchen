import { z } from "zod";

const API_URL = "https://api.mercadopago.com";
const TIMEOUT_MS = 10_000;

interface ClientOptions {
  accessToken: string;
  /** Otra dirección, para los tests. */
  apiUrl?: string;
}

interface MercadoPagoRequest {
  method: "GET" | "POST";
  path: string;
  body?: object;
  /** Si se repite un pedido con la misma clave, Mercado Pago lo hace una sola vez. */
  idempotencyKey?: string;
}

/** La documentación no fija la forma de un error: se toma el mensaje si está. */
const errorSchema = z.object({ message: z.string() });

/** Pedidos a la API de Mercado Pago. Se usa `fetch` y no su SDK: son cuatro llamadas (D-71). */
export class MercadoPagoClient {
  private readonly accessToken: string;
  private readonly apiUrl: string;

  constructor({ accessToken, apiUrl = API_URL }: ClientOptions) {
    this.accessToken = accessToken;
    this.apiUrl = apiUrl;
  }

  /** Comprueba que la respuesta tenga la forma esperada. Si algo sale mal, lanza un error. */
  async send<Data>(
    { method, path, body, idempotencyKey }: MercadoPagoRequest,
    schema: z.ZodType<Data>,
  ): Promise<Data> {
    const response = await fetch(new URL(path, this.apiUrl), {
      method,
      headers: {
        authorization: `Bearer ${this.accessToken}`,
        "content-type": "application/json",
        ...(idempotencyKey && { "x-idempotency-key": idempotencyKey }),
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const content: unknown = await response.json().catch(() => null);
    if (response.ok) return schema.parse(content);

    const { data } = errorSchema.safeParse(content);
    throw new Error(
      `Mercado Pago respondió ${response.status} en ${method} ${path}: ${data?.message ?? "sin detalle"}`,
    );
  }
}

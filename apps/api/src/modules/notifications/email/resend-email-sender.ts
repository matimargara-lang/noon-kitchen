import { z } from "zod";
import type { Email, EmailSender } from "./email-sender.js";

const API_URL = "https://api.resend.com";
const TIMEOUT_MS = 10_000;

/** La forma de un error sale del código de su SDK: la documentación solo lista los nombres. */
const errorSchema = z.object({ name: z.string(), message: z.string() });

interface ResendOptions {
  apiKey: string;
  /** Quién figura como remitente: `Noon Kitchen <avisos@ejemplo.com>`. */
  from: string;
  /** Otra dirección, para los tests. */
  apiUrl?: string;
}

/**
 * Adapter de Resend. Sigue su documentación y se prueba contra un servidor falso: **nunca se usó con
 * el servicio real** (D-74).
 */
export class ResendEmailSender implements EmailSender {
  private readonly apiKey: string;
  private readonly from: string;
  private readonly apiUrl: string;

  constructor({ apiKey, from, apiUrl = API_URL }: ResendOptions) {
    this.apiKey = apiKey;
    this.from = from;
    this.apiUrl = apiUrl;
  }

  async send({ to, subject, text, idempotencyKey }: Email): Promise<void> {
    const response = await fetch(new URL("/emails", this.apiUrl), {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.apiKey}`,
        "content-type": "application/json",
        // Resend rechaza los pedidos que no dicen qué programa los manda.
        "user-agent": "email-sender/1.0",
        ...(idempotencyKey && { "idempotency-key": idempotencyKey }),
      },
      body: JSON.stringify({ from: this.from, to, subject, text }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return;

    const content: unknown = await response.json().catch(() => null);
    const { data } = errorSchema.safeParse(content);
    const detail = data ? `${data.name}: ${data.message}` : "sin detalle";
    throw new Error(`Resend respondió ${response.status}. ${detail}`);
  }
}

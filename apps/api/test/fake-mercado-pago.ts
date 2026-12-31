import { createHmac, randomUUID } from "node:crypto";
import { createServer, type IncomingMessage } from "node:http";
import { z } from "zod";
import { MercadoPagoClient } from "../src/modules/payments/mercado-pago/mercado-pago-client.js";
import { MercadoPagoGateway } from "../src/modules/payments/mercado-pago/mercado-pago-gateway.js";
import type { TestApp } from "./test-app.js";

const ACCESS_TOKEN = "clave-de-prueba";
const WEBHOOK_SECRET = "firma-de-prueba";

const httpsUrl = z.url({ protocol: /^https$/ });
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}[+-]\d{2}:\d{2}$/);

/** Lo que la documentación exige al preparar un cobro. Estricto: un campo mal escrito no pasa. */
const preferenceSchema = z.strictObject({
  items: z
    .array(
      z.strictObject({
        id: z.string(),
        title: z.string(),
        quantity: z.int().positive(),
        unit_price: z.number().positive(),
        currency_id: z.literal("ARS"),
      }),
    )
    .min(1),
  external_reference: z.string().regex(/^[\w-]{1,64}$/),
  back_urls: z.strictObject({ success: httpsUrl, pending: httpsUrl, failure: httpsUrl }),
  auto_return: z.enum(["approved", "all"]),
  binary_mode: z.boolean(),
  payment_methods: z.strictObject({
    excluded_payment_types: z.array(z.strictObject({ id: z.string() })),
  }),
  expires: z.literal(true),
  expiration_date_from: date,
  expiration_date_to: date,
});
const refundSchema = z.strictObject({ amount: z.number().positive() });

type Preference = z.infer<typeof preferenceSchema>;

interface Payment {
  id: number;
  status: "approved" | "rejected";
  date_approved: string | null;
  external_reference: string;
  transaction_amount: number;
}

interface Refund {
  paymentId: string;
  amount: number;
}

interface Answer {
  status: number;
  content: object;
}

/** Un Mercado Pago de mentira, que responde como dice la documentación del 31/12/2026. */
export interface FakeMercadoPago {
  gateway: MercadoPagoGateway;
  preferences: Preference[];
  /** Los que se hicieron, por su clave: la misma dos veces cuenta una. */
  refunds: ReadonlyMap<string, Refund>;
  setIsDown: (isDown: boolean) => void;
  setHasBalance: (hasBalance: boolean) => void;
  /** Alguien paga con el enlace de esa referencia. Devuelve el id del pago. */
  pay: (reference: string, status: Payment["status"]) => string;
  close: () => void;
}

export async function startFakeMercadoPago(): Promise<FakeMercadoPago> {
  const preferences: Preference[] = [];
  const payments: Payment[] = [];
  const refunds = new Map<string, Refund>();
  let isDown = false;
  let hasBalance = true;

  function refund(paymentId: string, key: unknown, body: unknown): Answer {
    if (typeof key !== "string") return fail(400, "Header-X-Idempotency-Key-can't-be-null");
    if (!hasBalance) return fail(400, "Sin saldo.");
    refunds.set(key, { paymentId, ...refundSchema.parse(body) });
    return { status: 201, content: { id: refunds.size, status: "approved" } };
  }

  function answer({ method, headers }: IncomingMessage, url: URL, body: unknown): Answer {
    if (isDown) return fail(500, "internal_error");
    if (headers.authorization !== `Bearer ${ACCESS_TOKEN}`) return fail(401, "Invalid-token");
    const path = `${method} ${url.pathname}`;
    if (path === "POST /checkout/preferences") {
      const preference = preferenceSchema.parse(body);
      preferences.push(preference);
      const init_point = `https://mercadopago.example/${preference.external_reference}`;
      return { status: 201, content: { id: randomUUID(), init_point } };
    }
    if (path === "GET /v1/payments/search") {
      const reference = url.searchParams.get("external_reference");
      const results = payments.filter((payment) => payment.external_reference === reference);
      return { status: 200, content: { paging: {}, results: results.toReversed() } };
    }
    const [, id = "", action] = /^\/v1\/payments\/(\d+)(\/refunds)?$/.exec(url.pathname) ?? [];
    const payment = payments.find((candidate) => String(candidate.id) === id);
    if (!payment) return fail(404, "Payment not found");
    return action
      ? refund(id, headers["x-idempotency-key"], body)
      : { status: 200, content: payment };
  }

  const server = createServer((request, response) => {
    void readJson(request).then((body) => {
      let result: Answer;
      try {
        result = answer(request, new URL(request.url ?? "/", "http://localhost"), body);
      } catch (error: unknown) {
        result = fail(400, String(error));
      }
      response.writeHead(result.status, { "content-type": "application/json" });
      response.end(JSON.stringify(result.content));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("El servidor no abrió.");

  return {
    gateway: new MercadoPagoGateway({
      client: new MercadoPagoClient({
        accessToken: ACCESS_TOKEN,
        apiUrl: `http://localhost:${address.port}`,
      }),
      webhookSecret: WEBHOOK_SECRET,
    }),
    preferences,
    refunds,
    setIsDown: (value) => (isDown = value),
    setHasBalance: (value) => (hasBalance = value),
    pay: (reference, status) => {
      // Un id largo, como los reales: no entra en un entero de 32 bits.
      const id = 18_552_260_055 + payments.length;
      const now = new Date().toISOString();
      payments.push({
        id,
        status,
        date_approved: status === "approved" ? now : null,
        external_reference: reference,
        transaction_amount: 1,
      });
      return String(id);
    },
    close: () => server.close(),
  };
}

function fail(status: number, message: string): Answer {
  return { status, content: { message } };
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  const text = (await request.toArray()).join("");
  return text === "" ? undefined : JSON.parse(text);
}

/** Avisa de un pago como lo hace Mercado Pago. */
export function sendNotice(
  app: TestApp,
  paymentId: string,
  { secret = WEBHOOK_SECRET, type = "payment" } = {},
): Promise<Response> {
  const requestId = randomUUID();
  const timestamp = Math.floor(Date.now() / 1000);
  const signed = `id:${paymentId};request-id:${requestId};ts:${timestamp};`;
  const hash = createHmac("sha256", secret).update(signed).digest("hex");
  return app.request(`payment-notices?data.id=${paymentId}&type=${type}`, {
    method: "POST",
    body: { id: 12345, type, action: "payment.created", data: { id: paymentId } },
    headers: { "x-signature": `ts=${timestamp},v1=${hash}`, "x-request-id": requestId },
  });
}

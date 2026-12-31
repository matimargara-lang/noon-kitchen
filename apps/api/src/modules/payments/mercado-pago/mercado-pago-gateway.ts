import {
  InvalidNoticeError,
  type CheckoutRequest,
  type GatewayResult,
  type PaymentGateway,
  type PaymentNotice,
  type RefundRequest,
} from "../gateway/payment-gateway.js";
import { isAuthenticNotice } from "./is-authentic-notice.js";
import type { MercadoPagoClient } from "./mercado-pago-client.js";
import {
  noticeBodySchema,
  paymentSchema,
  paymentSearchSchema,
  preferenceSchema,
  refundSchema,
} from "./mercado-pago.schemas.js";

/** Reembolsos que Mercado Pago aceptó: el segundo todavía está viajando a la tarjeta. */
const ACCEPTED_REFUNDS = new Set(["approved", "in_process"]);

interface GatewayOptions {
  client: MercadoPagoClient;
  webhookSecret: string;
}

/**
 * Adapter de Mercado Pago, con Checkout Pro. Sigue su documentación y se prueba contra un servidor
 * falso: **nunca se usó con el servicio real** (D-71).
 */
export class MercadoPagoGateway implements PaymentGateway {
  readonly provider = "mercado_pago";
  private readonly client: MercadoPagoClient;
  private readonly webhookSecret: string;

  constructor({ client, webhookSecret }: GatewayOptions) {
    this.client = client;
    this.webhookSecret = webhookSecret;
  }

  async createCheckout(request: CheckoutRequest): Promise<string> {
    const { reference, amount, returnUrl, expiresAt } = request;
    const preference = await this.client.send(
      {
        method: "POST",
        path: "/checkout/preferences",
        body: {
          items: [
            {
              id: reference,
              title: "Viandas de Noon Kitchen",
              quantity: 1,
              unit_price: Number(amount),
              currency_id: "ARS",
            },
          ],
          external_reference: reference,
          back_urls: { success: returnUrl, pending: returnUrl, failure: returnUrl },
          auto_return: "approved",
          // Aprobado o rechazado en el momento: las viandas se guardan solo 10 minutos (RN-29).
          binary_mode: true,
          payment_methods: { excluded_payment_types: [{ id: "ticket" }] },
          expires: true,
          expiration_date_from: formatDate(new Date()),
          expiration_date_to: formatDate(expiresAt),
        },
      },
      preferenceSchema,
    );
    return preference.init_point;
  }

  /**
   * Un rechazo no resuelve el cobro: con el mismo enlace se puede probar otra tarjeta. Si se diera
   * por cerrado, ese segundo intento quedaría cobrado y sin pedido (RNF-02).
   */
  async findResult(reference: string): Promise<GatewayResult | null> {
    const query = new URLSearchParams({
      external_reference: reference,
      sort: "date_created",
      criteria: "desc",
    });
    const { results } = await this.client.send(
      { method: "GET", path: `/v1/payments/search?${query}` },
      paymentSearchSchema,
    );
    // Vienen del más nuevo al más viejo: si hubiera dos aprobados, vale el primero que se hizo.
    const approved = results.findLast((payment) => payment.status === "approved");
    if (!approved) return null;
    if (!approved.date_approved)
      throw new Error(`El pago ${approved.id} no dice cuándo se aprobó.`);
    return {
      status: "approved",
      externalId: approved.id,
      approvedAt: new Date(approved.date_approved),
    };
  }

  async refund({ reference, externalId, amount }: RefundRequest): Promise<void> {
    const { status } = await this.client.send(
      {
        method: "POST",
        path: `/v1/payments/${encodeURIComponent(externalId)}/refunds`,
        body: { amount: Number(amount) },
        idempotencyKey: reference,
      },
      refundSchema,
    );
    if (!ACCEPTED_REFUNDS.has(status)) {
      throw new Error(`Mercado Pago dejó el reembolso como «${status}».`);
    }
  }

  async readNotice({ headers, query, body }: PaymentNotice): Promise<string | null> {
    const dataId = readText(query["data.id"]);
    const isAuthentic = isAuthenticNotice({
      signature: readText(headers["x-signature"]),
      requestId: readText(headers["x-request-id"]),
      dataId,
      secret: this.webhookSecret,
    });
    if (!isAuthentic) throw new InvalidNoticeError();

    const notice = noticeBodySchema.safeParse(body);
    if (dataId === undefined || notice.data?.type !== "payment") return null;
    const payment = await this.client.send(
      { method: "GET", path: `/v1/payments/${encodeURIComponent(dataId)}` },
      paymentSchema,
    );
    return payment.external_reference ?? null;
  }
}

function readText(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/** Con la zona horaria en números, como la escribe la documentación: `…-04:00`, no `…Z`. */
function formatDate(moment: Date): string {
  return moment.toISOString().replace("Z", "+00:00");
}

import type { IncomingHttpHeaders } from "node:http";

export type PaymentProvider = "simulated" | "mercado_pago";

export interface CheckoutRequest {
  /** Nuestro id del pago. El proveedor lo guarda y sirve para preguntarle después. */
  reference: string;
  amount: string;
  /** A dónde vuelve el cliente cuando termina. */
  returnUrl: string;
  /** Hasta cuándo se puede pagar. */
  expiresAt: Date;
}

/** Cómo salió un cobro, según el proveedor. */
export type GatewayResult =
  | { status: "approved"; externalId: string; approvedAt: Date }
  | { status: "rejected"; externalId: string };

export interface RefundRequest {
  /** Nuestro id del reembolso: si se pide dos veces con el mismo, el proveedor devuelve una sola. */
  reference: string;
  /** Id que el proveedor le dio al cobro. */
  externalId: string;
  amount: string;
}

/** Un aviso del proveedor, tal como llegó. Puede haberlo mandado cualquiera. */
export interface PaymentNotice {
  headers: IncomingHttpHeaders;
  query: Record<string, unknown>;
  body: unknown;
}

/** El aviso no lo mandó el proveedor, o no se puede comprobar. */
export class InvalidNoticeError extends Error {
  override name = "InvalidNoticeError";

  constructor() {
    super("El aviso no tiene una firma válida.");
  }
}

/** Cobra y devuelve plata. Quien lo usa no sabe qué proveedor hay detrás (D-10). */
export interface PaymentGateway {
  readonly provider: PaymentProvider;
  /** Prepara el cobro y devuelve la dirección donde se paga. Se puede repetir con el mismo `reference`. */
  createCheckout(request: CheckoutRequest): Promise<string>;
  /** Cómo salió un cobro, o `null` si todavía se puede pagar. */
  findResult(reference: string): Promise<GatewayResult | null>;
  /** Devuelve la plata. Falla si el proveedor no pudo hacerlo. */
  refund(request: RefundRequest): Promise<void>;
  /**
   * De qué cobro habla un aviso: devuelve su `reference`, o `null` si no es de un cobro. Falla con
   * `InvalidNoticeError` si no se puede comprobar quién lo mandó.
   */
  readNotice(notice: PaymentNotice): Promise<string | null>;
}

/** Token para pedirle a NestJS el que cobra. */
export const PAYMENT_GATEWAY = Symbol("PAYMENT_GATEWAY");

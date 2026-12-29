export interface CheckoutRequest {
  /** Nuestro id del pago. El proveedor lo guarda y sirve para preguntarle después. */
  reference: string;
  amount: string;
  /** A dónde vuelve el cliente cuando termina. */
  returnUrl: string;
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

/** Cobra y devuelve plata. Quien lo usa no sabe qué proveedor hay detrás (D-10). */
export interface PaymentGateway {
  /** Prepara el cobro y devuelve la dirección donde se paga. Repetirlo no crea otro cobro. */
  createCheckout(request: CheckoutRequest): Promise<string>;
  /** Cómo salió un cobro, o `null` si todavía no se resolvió. */
  findResult(reference: string): Promise<GatewayResult | null>;
  /** Devuelve la plata. Falla si el proveedor no pudo hacerlo. */
  refund(request: RefundRequest): Promise<void>;
}

/** Token para pedirle a NestJS el que cobra. */
export const PAYMENT_GATEWAY = Symbol("PAYMENT_GATEWAY");

import type { Env } from "../../../shared/config/env.js";
import type { Database } from "../../../shared/database/index.js";
import { MercadoPagoClient } from "../mercado-pago/mercado-pago-client.js";
import { MercadoPagoGateway } from "../mercado-pago/mercado-pago-gateway.js";
import { SimulatedPaymentGateway } from "../simulated/simulated-payment-gateway.js";
import type { PaymentGateway } from "./payment-gateway.js";

type PaymentEnv = Pick<Env, "MERCADO_PAGO_ACCESS_TOKEN" | "MERCADO_PAGO_WEBHOOK_SECRET">;

/** Elige quién cobra: Mercado Pago si están sus claves y, si no, los pagos simulados. */
export function createPaymentGateway(env: PaymentEnv, database: Database): PaymentGateway {
  const { MERCADO_PAGO_ACCESS_TOKEN: accessToken, MERCADO_PAGO_WEBHOOK_SECRET: webhookSecret } =
    env;
  if (accessToken === undefined || webhookSecret === undefined) {
    return new SimulatedPaymentGateway(database);
  }
  return new MercadoPagoGateway({ client: new MercadoPagoClient({ accessToken }), webhookSecret });
}

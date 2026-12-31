import { getTotal } from "@noon-kitchen/contracts";
import { and, eq } from "drizzle-orm";
import { readEnv } from "../../../shared/config/env.js";
import type { Database } from "../../../shared/database/index.js";
import {
  InvalidNoticeError,
  type CheckoutRequest,
  type GatewayResult,
  type PaymentGateway,
  type RefundRequest,
} from "../gateway/payment-gateway.js";
import { simulatedCharges, simulatedRefunds } from "./simulated-charges.schema.js";

/** Adapter que cobra de mentira: quien paga elige en una pantalla cómo sale (D-14). */
export class SimulatedPaymentGateway implements PaymentGateway {
  readonly provider = "simulated";

  constructor(private readonly database: Database) {}

  async createCheckout({ reference, amount, returnUrl }: CheckoutRequest): Promise<string> {
    const [charge] = await this.database
      .insert(simulatedCharges)
      .values({ reference, amount, returnUrl })
      // No cambia nada, pero devuelve el que ya existía.
      .onConflictDoUpdate({ target: simulatedCharges.reference, set: { reference } })
      .returning({ id: simulatedCharges.id });
    if (!charge) throw new Error("La base no devolvió el cobro simulado.");
    return new URL(`/pago-simulado/${charge.id}`, readEnv().WEB_URL).href;
  }

  async findResult(reference: string): Promise<GatewayResult | null> {
    const [charge] = await this.database
      .select()
      .from(simulatedCharges)
      .where(eq(simulatedCharges.reference, reference));
    if (charge?.status === "rejected") return { status: "rejected", externalId: charge.id };
    if (charge?.status === "approved" && charge.decidedAt) {
      return { status: "approved", externalId: charge.id, approvedAt: charge.decidedAt };
    }
    return null;
  }

  /** Como un proveedor real, no devuelve dos veces el mismo pedido ni más de lo que cobró. */
  async refund({ reference, externalId, amount }: RefundRequest): Promise<void> {
    if (await this.takeRejection(externalId)) throw new Error("No hay saldo para devolver.");
    await this.database.transaction(async (transaction) => {
      const [charge] = await transaction
        .select({ amount: simulatedCharges.amount })
        .from(simulatedCharges)
        .where(and(eq(simulatedCharges.id, externalId), eq(simulatedCharges.status, "approved")))
        .for("update");
      if (!charge) throw new Error("No hay un cobro aprobado para devolver.");

      const previous = await transaction
        .select()
        .from(simulatedRefunds)
        .where(eq(simulatedRefunds.chargeId, externalId));
      if (previous.some((refund) => refund.reference === reference)) return;

      const amounts = [...previous.map((refund) => refund.amount), amount];
      const refunded = getTotal(amounts.map((price) => ({ price, quantity: 1 })));
      if (Number(refunded) > Number(charge.amount)) {
        throw new Error("No se puede devolver más de lo que se cobró.");
      }
      await transaction
        .insert(simulatedRefunds)
        .values({ reference, chargeId: externalId, amount });
    });
  }

  /** Los pagos simulados no avisan: cualquiera que diga hacerlo miente. */
  readNotice(): Promise<never> {
    return Promise.reject(new InvalidNoticeError());
  }

  /** Si este reembolso tiene que fallar. Gasta la marca: el próximo intento sale bien. */
  private async takeRejection(chargeId: string): Promise<boolean> {
    const marked = await this.database
      .update(simulatedCharges)
      .set({ rejectsNextRefund: false })
      .where(and(eq(simulatedCharges.id, chargeId), eq(simulatedCharges.rejectsNextRefund, true)))
      .returning({ id: simulatedCharges.id });
    return marked.length > 0;
  }
}

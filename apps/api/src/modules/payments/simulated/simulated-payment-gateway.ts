import { Inject, Injectable } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { readEnv } from "../../../shared/config/env.js";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import type {
  CheckoutRequest,
  GatewayResult,
  PaymentGateway,
  RefundRequest,
} from "../gateway/payment-gateway.js";
import { simulatedCharges } from "./simulated-charges.schema.js";

/** Adapter que cobra de mentira: quien paga elige en una pantalla cómo sale (D-14). */
@Injectable()
export class SimulatedPaymentGateway implements PaymentGateway {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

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

  async refund({ externalId }: RefundRequest): Promise<void> {
    const refunded = await this.database
      .update(simulatedCharges)
      .set({ refundedAt: new Date() })
      .where(and(eq(simulatedCharges.id, externalId), eq(simulatedCharges.status, "approved")))
      .returning({ id: simulatedCharges.id });
    if (refunded.length === 0) throw new Error("No hay un cobro aprobado para devolver.");
  }
}

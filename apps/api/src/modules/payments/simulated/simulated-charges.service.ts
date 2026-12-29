import type { SimulatedCharge, SimulatedDecision } from "@noon-kitchen/contracts";
import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { simulatedCharges } from "./simulated-charges.schema.js";

/** La pantalla de pago del proveedor simulado. */
@Injectable()
export class SimulatedChargesService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async find(id: string): Promise<SimulatedCharge> {
    const [charge] = await this.database
      .select({
        amount: simulatedCharges.amount,
        status: simulatedCharges.status,
        returnUrl: simulatedCharges.returnUrl,
      })
      .from(simulatedCharges)
      .where(eq(simulatedCharges.id, id));
    if (!charge) throw new NotFoundException("Ese pago no existe.");
    return charge;
  }

  /** Aprueba el cobro de esa dirección, como si alguien tocara el botón. Lo usa la demo. */
  async approve(checkoutUrl: string, now: Date): Promise<void> {
    const id = new URL(checkoutUrl).pathname.split("/").at(-1) ?? "";
    await this.decide(id, { status: "approved" }, now);
  }

  async decide(id: string, { status }: SimulatedDecision, now: Date): Promise<void> {
    const decided = await this.database
      .update(simulatedCharges)
      .set({ status, decidedAt: now })
      .where(and(eq(simulatedCharges.id, id), eq(simulatedCharges.status, "pending")))
      .returning({ id: simulatedCharges.id });
    if (decided.length === 0) throw new ConflictException("Este pago ya se resolvió.");
  }
}

import { z } from "zod";
import { priceSchema } from "./menu.js";

/** Dónde se paga una compra: la pantalla del proveedor. */
export const checkoutSchema = z.object({ url: z.url() });

export type Checkout = z.infer<typeof checkoutSchema>;

/** Cobro del proveedor simulado, como lo ve quien va a pagarlo. */
export const simulatedChargeSchema = z.object({
  amount: priceSchema,
  status: z.enum(["pending", "approved", "rejected"]),
  /** A dónde se vuelve después de pagar. */
  returnUrl: z.url(),
});

export type SimulatedCharge = z.infer<typeof simulatedChargeSchema>;

/** Cómo sale un pago simulado: lo elige quien paga. */
export const simulatedDecisionSchema = z.object({ status: z.enum(["approved", "rejected"]) });

export type SimulatedDecision = z.infer<typeof simulatedDecisionSchema>;

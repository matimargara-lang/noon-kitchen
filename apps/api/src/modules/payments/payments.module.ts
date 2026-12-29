import { Module } from "@nestjs/common";
import { PAYMENT_GATEWAY } from "./gateway/payment-gateway.js";
import { PaymentsService } from "./payments.service.js";
import { SimulatedChargesController } from "./simulated/simulated-charges.controller.js";
import { SimulatedChargesService } from "./simulated/simulated-charges.service.js";
import { SimulatedPaymentGateway } from "./simulated/simulated-payment-gateway.js";

/** Cobros y reembolsos. */
@Module({
  controllers: [SimulatedChargesController],
  providers: [
    PaymentsService,
    SimulatedChargesService,
    { provide: PAYMENT_GATEWAY, useClass: SimulatedPaymentGateway },
  ],
  exports: [PaymentsService, SimulatedChargesService],
})
export class PaymentsModule {}

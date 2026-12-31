import { Module } from "@nestjs/common";
import { readEnv } from "../../shared/config/env.js";
import { DATABASE, type Database } from "../../shared/database/index.js";
import { createPaymentGateway } from "./gateway/create-payment-gateway.js";
import { PAYMENT_GATEWAY } from "./gateway/payment-gateway.js";
import { PaymentsService } from "./payments.service.js";
import { RefundsService } from "./refunds.service.js";
import { SimulatedChargesController } from "./simulated/simulated-charges.controller.js";
import { SimulatedChargesService } from "./simulated/simulated-charges.service.js";

/** Cobros y reembolsos. */
@Module({
  controllers: [SimulatedChargesController],
  providers: [
    PaymentsService,
    RefundsService,
    SimulatedChargesService,
    {
      provide: PAYMENT_GATEWAY,
      useFactory: (database: Database) => createPaymentGateway(readEnv(), database),
      inject: [DATABASE],
    },
  ],
  exports: [PaymentsService, RefundsService, SimulatedChargesService],
})
export class PaymentsModule {}

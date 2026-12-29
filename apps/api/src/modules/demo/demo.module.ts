import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/index.js";
import { IdentityModule } from "../identity/index.js";
import { OrdersModule } from "../orders/index.js";
import { PaymentsModule } from "../payments/index.js";
import { DemoAccessController } from "./access/demo-access.controller.js";
import { DemoAccessService } from "./access/demo-access.service.js";
import { ConcurrencyController } from "./concurrency/concurrency.controller.js";
import { ConcurrencyService } from "./concurrency/concurrency.service.js";
import { LastMealService } from "./concurrency/last-meal.service.js";
import { PurchasePayer } from "./purchase-payer.js";
import { DemoDataService } from "./sample-data/demo-data.service.js";
import { RenewDemoController } from "./sample-data/renew-demo.controller.js";
import { SampleMenusService } from "./sample-data/sample-menus.service.js";
import { SamplePurchasesService } from "./sample-data/sample-purchases.service.js";

/** Lo que solo existe en la versión pública de prueba (D-18). Con `DEMO_MODE` apagado, no se carga. */
@Module({
  imports: [CatalogModule, IdentityModule, OrdersModule, PaymentsModule],
  controllers: [ConcurrencyController, DemoAccessController, RenewDemoController],
  providers: [
    ConcurrencyService,
    DemoAccessService,
    DemoDataService,
    LastMealService,
    PurchasePayer,
    SampleMenusService,
    SamplePurchasesService,
  ],
})
export class DemoModule {}

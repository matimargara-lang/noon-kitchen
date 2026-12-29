import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/index.js";
import { IdentityModule } from "../identity/index.js";
import { OrdersModule } from "../orders/index.js";
import { PaymentsModule } from "../payments/index.js";
import { DemoAccessController } from "./access/demo-access.controller.js";
import { DemoAccessService } from "./access/demo-access.service.js";
import { DemoDataService } from "./sample-data/demo-data.service.js";
import { SampleMenusService } from "./sample-data/sample-menus.service.js";
import { SamplePurchasesService } from "./sample-data/sample-purchases.service.js";

/** Lo que solo existe en la versión pública de prueba (D-18). Con `DEMO_MODE` apagado, no se carga. */
@Module({
  imports: [CatalogModule, IdentityModule, OrdersModule, PaymentsModule],
  controllers: [DemoAccessController],
  providers: [DemoAccessService, DemoDataService, SampleMenusService, SamplePurchasesService],
})
export class DemoModule {}

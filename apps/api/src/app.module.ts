import { Module } from "@nestjs/common";
import { HealthModule } from "./health/health.module.js";
import { CatalogModule } from "./modules/catalog/index.js";
import { IdentityModule } from "./modules/identity/index.js";
import { NotificationsModule } from "./modules/notifications/index.js";
import { OrdersModule } from "./modules/orders/index.js";
import { PaymentsModule } from "./modules/payments/index.js";
import { ReportsModule } from "./modules/reports/index.js";
import { DatabaseModule } from "./shared/database/index.js";

/** Módulo raíz: reúne a todos los demás. */
@Module({
  imports: [
    DatabaseModule,
    HealthModule,
    IdentityModule,
    CatalogModule,
    PaymentsModule,
    NotificationsModule,
    OrdersModule,
    ReportsModule,
  ],
})
export class AppModule {}

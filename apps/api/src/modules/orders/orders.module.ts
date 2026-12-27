import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/index.js";
import { NotificationsModule } from "../notifications/index.js";
import { PaymentsModule } from "../payments/index.js";

/** Reservas, turnos, retiro, mostrador y cocina. */
@Module({
  imports: [CatalogModule, NotificationsModule, PaymentsModule],
})
export class OrdersModule {}

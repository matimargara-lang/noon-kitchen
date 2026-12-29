import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/index.js";
import { NotificationsModule } from "../notifications/index.js";
import { PaymentsModule } from "../payments/index.js";
import { PickupSettingsController } from "./pickup-settings/pickup-settings.controller.js";
import { PickupSettingsService } from "./pickup-settings/pickup-settings.service.js";

/** Reservas, turnos, retiro, mostrador y cocina. */
@Module({
  imports: [CatalogModule, NotificationsModule, PaymentsModule],
  controllers: [PickupSettingsController],
  providers: [PickupSettingsService],
})
export class OrdersModule {}

import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/index.js";
import { NotificationsModule } from "../notifications/index.js";
import { PaymentsModule } from "../payments/index.js";
import { PickupSettingsController } from "./pickup-settings/pickup-settings.controller.js";
import { PickupSettingsService } from "./pickup-settings/pickup-settings.service.js";
import { ShopHoursController } from "./pickup-settings/shop-hours.controller.js";
import { PickupSlotsController } from "./pickup-slots/pickup-slots.controller.js";
import { PickupSlotsService } from "./pickup-slots/pickup-slots.service.js";
import { PickupsController } from "./pickups/pickups.controller.js";
import { PickupsService } from "./pickups/pickups.service.js";
import { CustomerOrdersService } from "./purchases/customer-orders.service.js";
import { OrderMealsService } from "./purchases/order-meals.service.js";
import { PurchasePaymentsService } from "./purchases/purchase-payments.service.js";
import { PurchasesController } from "./purchases/purchases.controller.js";
import { PurchasesService } from "./purchases/purchases.service.js";
import { ReservedMealsModule } from "./purchases/reserved-meals.module.js";
import { SettlePurchasesController } from "./purchases/settle-purchases.controller.js";

/** Reservas, turnos, retiro, mostrador y cocina. */
@Module({
  imports: [CatalogModule, NotificationsModule, PaymentsModule, ReservedMealsModule],
  controllers: [
    PickupSettingsController,
    PickupSlotsController,
    PickupsController,
    PurchasesController,
    SettlePurchasesController,
    ShopHoursController,
  ],
  providers: [
    CustomerOrdersService,
    OrderMealsService,
    PickupSettingsService,
    PickupSlotsService,
    PickupsService,
    PurchasePaymentsService,
    PurchasesService,
  ],
  exports: [PickupSettingsService, PurchasePaymentsService, PurchasesService],
})
export class OrdersModule {}

import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/index.js";
import { NotificationsModule } from "../notifications/index.js";
import { PaymentsModule } from "../payments/index.js";
import { CancellationsController } from "./cancellations/cancellations.controller.js";
import { CancellationsService } from "./cancellations/cancellations.service.js";
import { CounterSalesController } from "./counter-sales/counter-sales.controller.js";
import { CounterSalesService } from "./counter-sales/counter-sales.service.js";
import { KitchenController } from "./kitchen/kitchen.controller.js";
import { KitchenService } from "./kitchen/kitchen.service.js";
import { PickupSettingsController } from "./pickup-settings/pickup-settings.controller.js";
import { PickupSettingsService } from "./pickup-settings/pickup-settings.service.js";
import { ShopHoursController } from "./pickup-settings/shop-hours.controller.js";
import { PickupSlotsController } from "./pickup-slots/pickup-slots.controller.js";
import { PickupSlotsService } from "./pickup-slots/pickup-slots.service.js";
import { ClosePickupsController } from "./pickups/close-pickups.controller.js";
import { PickupsController } from "./pickups/pickups.controller.js";
import { PickupsService } from "./pickups/pickups.service.js";
import { CustomerOrdersService } from "./purchases/customer-orders.service.js";
import { OrderMealsService } from "./purchases/order-meals.service.js";
import { PurchasePaymentsService } from "./purchases/purchase-payments.service.js";
import { PurchasesController } from "./purchases/purchases.controller.js";
import { PurchasesService } from "./purchases/purchases.service.js";
import { SettlePurchasesController } from "./purchases/settle-purchases.controller.js";
import { TakenMealsModule } from "./taken-meals/taken-meals.module.js";

/** Reservas, turnos, retiro, mostrador y cocina. */
@Module({
  imports: [CatalogModule, NotificationsModule, PaymentsModule, TakenMealsModule],
  controllers: [
    CancellationsController,
    ClosePickupsController,
    CounterSalesController,
    KitchenController,
    PickupSettingsController,
    PickupSlotsController,
    PickupsController,
    PurchasesController,
    SettlePurchasesController,
    ShopHoursController,
  ],
  providers: [
    CancellationsService,
    CounterSalesService,
    CustomerOrdersService,
    KitchenService,
    OrderMealsService,
    PickupSettingsService,
    PickupSlotsService,
    PickupsService,
    PurchasePaymentsService,
    PurchasesService,
  ],
  exports: [
    CounterSalesService,
    KitchenService,
    PickupSettingsService,
    PickupsService,
    PurchasePaymentsService,
    PurchasesService,
  ],
})
export class OrdersModule {}

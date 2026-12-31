import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/index.js";
import { IdentityModule } from "../identity/index.js";
import { NotificationsModule } from "../notifications/index.js";
import { PaymentsModule } from "../payments/index.js";
import { CounterSalesController } from "./counter-sales/counter-sales.controller.js";
import { CounterSalesService } from "./counter-sales/counter-sales.service.js";
import { FailedRefundsController } from "./failed-refunds/failed-refunds.controller.js";
import { FailedRefundsService } from "./failed-refunds/failed-refunds.service.js";
import { KitchenController } from "./kitchen/kitchen.controller.js";
import { KitchenService } from "./kitchen/kitchen.service.js";
import { CancellationsService } from "./order-changes/cancellations.service.js";
import { OrderChangesController } from "./order-changes/order-changes.controller.js";
import { OrderRefundsService } from "./order-changes/order-refunds.service.js";
import { PickupTimeService } from "./order-changes/pickup-time.service.js";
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
import { PaymentNoticesController } from "./purchases/payment-notices.controller.js";
import { PurchasePaymentsService } from "./purchases/purchase-payments.service.js";
import { PurchasesController } from "./purchases/purchases.controller.js";
import { PurchasesService } from "./purchases/purchases.service.js";
import { SettlePurchasesController } from "./purchases/settle-purchases.controller.js";
import { RemindersService } from "./reminders/reminders.service.js";
import { SendRemindersController } from "./reminders/send-reminders.controller.js";
import { ClosedDayOrdersService } from "./shop-failures/closed-day-orders.service.js";
import { ClosedDaysController } from "./shop-failures/closed-days.controller.js";
import { MealChoicesController } from "./shop-failures/meal-choices.controller.js";
import { MealChoicesService } from "./shop-failures/meal-choices.service.js";
import { MissingMealsService } from "./shop-failures/missing-meals.service.js";
import { OrderNoticesService } from "./shop-failures/order-notices.service.js";
import { SettleShopFailuresController } from "./shop-failures/settle-shop-failures.controller.js";
import { ShopFailuresService } from "./shop-failures/shop-failures.service.js";
import { UnavailableDishesController } from "./shop-failures/unavailable-dishes.controller.js";
import { TakenMealsModule } from "./taken-meals/taken-meals.module.js";

/** Reservas, turnos, retiro, mostrador, cocina y lo que el local no puede cumplir. */
@Module({
  imports: [CatalogModule, IdentityModule, NotificationsModule, PaymentsModule, TakenMealsModule],
  controllers: [
    ClosedDaysController,
    ClosePickupsController,
    CounterSalesController,
    FailedRefundsController,
    KitchenController,
    MealChoicesController,
    OrderChangesController,
    PaymentNoticesController,
    PickupSettingsController,
    PickupSlotsController,
    PickupsController,
    PurchasesController,
    SendRemindersController,
    SettlePurchasesController,
    SettleShopFailuresController,
    ShopHoursController,
    UnavailableDishesController,
  ],
  providers: [
    CancellationsService,
    ClosedDayOrdersService,
    CounterSalesService,
    CustomerOrdersService,
    FailedRefundsService,
    KitchenService,
    MealChoicesService,
    MissingMealsService,
    OrderMealsService,
    OrderNoticesService,
    OrderRefundsService,
    PickupSettingsService,
    PickupSlotsService,
    PickupTimeService,
    PickupsService,
    PurchasePaymentsService,
    PurchasesService,
    RemindersService,
    ShopFailuresService,
  ],
  exports: [
    CancellationsService,
    CounterSalesService,
    CustomerOrdersService,
    KitchenService,
    PickupSettingsService,
    PickupsService,
    PurchasePaymentsService,
    PurchasesService,
    RemindersService,
    ShopFailuresService,
  ],
})
export class OrdersModule {}

import { Module } from "@nestjs/common";
import { ClosedDaysController } from "./closed-days/closed-days.controller.js";
import { ClosedDaysService } from "./closed-days/closed-days.service.js";
import { DishPhotosController } from "./dishes/dish-photos.controller.js";
import { DishPhotosService } from "./dishes/dish-photos.service.js";
import { DishesController } from "./dishes/dishes.controller.js";
import { DishesService } from "./dishes/dishes.service.js";
import { DishNamesService } from "./menus/dish-names.service.js";
import { MenusController } from "./menus/menus.controller.js";
import { MenusService } from "./menus/menus.service.js";
import { PublicMenuController } from "./menus/public-menu.controller.js";
import { PublicMenuService } from "./menus/public-menu.service.js";
import { StockService } from "./menus/stock.service.js";
import { StockSettingsController } from "./stock-settings/stock-settings.controller.js";
import { StockSettingsService } from "./stock-settings/stock-settings.service.js";

/** Platos, menú semanal, stock y días sin atención. */
@Module({
  controllers: [
    ClosedDaysController,
    DishesController,
    DishPhotosController,
    MenusController,
    PublicMenuController,
    StockSettingsController,
  ],
  providers: [
    ClosedDaysService,
    DishNamesService,
    DishesService,
    DishPhotosService,
    MenusService,
    PublicMenuService,
    StockService,
    StockSettingsService,
  ],
  exports: [
    ClosedDaysService,
    DishNamesService,
    DishesService,
    MenusService,
    StockService,
    StockSettingsService,
  ],
})
export class CatalogModule {}

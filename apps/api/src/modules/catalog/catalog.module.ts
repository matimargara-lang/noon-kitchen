import { Module } from "@nestjs/common";
import { ClosedDaysController } from "./closed-days/closed-days.controller.js";
import { ClosedDaysService } from "./closed-days/closed-days.service.js";
import { DishesController } from "./dishes/dishes.controller.js";
import { DishesService } from "./dishes/dishes.service.js";
import { MenusController } from "./menus/menus.controller.js";
import { MenusService } from "./menus/menus.service.js";

/** Platos, menú semanal, stock y días sin atención. */
@Module({
  controllers: [ClosedDaysController, DishesController, MenusController],
  providers: [ClosedDaysService, DishesService, MenusService],
})
export class CatalogModule {}

import { Module } from "@nestjs/common";
import { DishesController } from "./dishes/dishes.controller.js";
import { DishesService } from "./dishes/dishes.service.js";
import { MenusController } from "./menus/menus.controller.js";
import { MenusService } from "./menus/menus.service.js";

/** Platos, menú semanal y stock. */
@Module({
  controllers: [DishesController, MenusController],
  providers: [DishesService, MenusService],
})
export class CatalogModule {}

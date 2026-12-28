import { Module } from "@nestjs/common";
import { DishesController } from "./dishes/dishes.controller.js";
import { DishesService } from "./dishes/dishes.service.js";

/** Platos, menú semanal y stock. */
@Module({ controllers: [DishesController], providers: [DishesService] })
export class CatalogModule {}

import { getShopDate, type AffectedOrders } from "@noon-kitchen/contracts";
import { Controller, Get, HttpCode, HttpStatus, Param, Put } from "@nestjs/common";
import { z } from "zod";
import { AllowRoles } from "../../../shared/auth/index.js";
import { DailyDishesService } from "../../catalog/index.js";
import { MissingMealsService } from "./missing-meals.service.js";
import { ShopFailuresService } from "./shop-failures.service.js";

/** Platos de un día que no se van a poder preparar, para el administrador (RF-34). */
@AllowRoles("admin")
@Controller("unavailable-dishes/:id")
export class UnavailableDishesController {
  constructor(
    private readonly dailyDishesService: DailyDishesService,
    private readonly missingMealsService: MissingMealsService,
    private readonly shopFailuresService: ShopFailuresService,
  ) {}

  /** Cuántos pedidos lo llevan, para avisarlo antes de confirmar. */
  @Get("affected-orders")
  async countOrders(@Param("id", { schema: z.uuid() }) id: string): Promise<AffectedOrders> {
    return { orderCount: await this.missingMealsService.count(id) };
  }

  @Put()
  @HttpCode(HttpStatus.NO_CONTENT)
  async mark(@Param("id", { schema: z.uuid() }) id: string): Promise<void> {
    const now = new Date();
    await this.dailyDishesService.markUnavailable(id, getShopDate(now));
    await this.shopFailuresService.settle(now);
  }
}

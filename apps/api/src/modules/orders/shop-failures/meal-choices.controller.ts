import { replacementInputSchema, type ReplacementInput } from "@noon-kitchen/contracts";
import { Body, Controller, HttpCode, HttpStatus, Param, Post, Put } from "@nestjs/common";
import { z } from "zod";
import { AllowRoles, CurrentUserId } from "../../../shared/auth/index.js";
import { MealChoicesService } from "./meal-choices.service.js";

/** Lo que un cliente puede hacer con un plato que falta en su pedido (RF-35). */
@AllowRoles("customer")
@Controller("orders/:id/missing-meals/:lineId")
export class MealChoicesController {
  constructor(private readonly mealChoicesService: MealChoicesService) {}

  @Post("refund")
  @HttpCode(HttpStatus.NO_CONTENT)
  async refund(
    @CurrentUserId() userId: string,
    @Param("id", { schema: z.uuid() }) orderId: string,
    @Param("lineId", { schema: z.uuid() }) lineId: string,
  ): Promise<void> {
    await this.mealChoicesService.refund({ userId, orderId, lineId });
  }

  @Put("replacement")
  @HttpCode(HttpStatus.NO_CONTENT)
  async replace(
    @CurrentUserId() userId: string,
    @Param("id", { schema: z.uuid() }) orderId: string,
    @Param("lineId", { schema: z.uuid() }) lineId: string,
    @Body({ schema: replacementInputSchema }) { dailyDishId }: ReplacementInput,
  ): Promise<void> {
    await this.mealChoicesService.replace({ userId, orderId, lineId }, dailyDishId, new Date());
  }
}

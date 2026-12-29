import {
  counterSaleInputSchema,
  type CounterMenu,
  type CounterSale,
  type CounterSaleInput,
} from "@noon-kitchen/contracts";
import { Body, Controller, Get, Post } from "@nestjs/common";
import { AllowRoles, CurrentUserId } from "../../../shared/auth/index.js";
import { CounterSalesService } from "./counter-sales.service.js";

/** Ventas de mostrador (RF-43 y RF-44). */
@AllowRoles("counter")
@Controller()
export class CounterSalesController {
  constructor(private readonly counterSalesService: CounterSalesService) {}

  @Get("counter-menu")
  async findMenu(): Promise<CounterMenu> {
    return this.counterSalesService.findMenu(new Date());
  }

  @Post("counter-sales")
  async register(
    @CurrentUserId() sellerId: string,
    @Body({ schema: counterSaleInputSchema }) input: CounterSaleInput,
  ): Promise<CounterSale> {
    return this.counterSalesService.register(sellerId, input, new Date());
  }
}

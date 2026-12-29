import {
  closedDayInputSchema,
  serviceDateSchema,
  type AffectedOrders,
  type ClosedDay,
  type ClosedDayInput,
} from "@noon-kitchen/contracts";
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Put } from "@nestjs/common";
import { AllowRoles } from "../../../shared/auth/index.js";
import { ClosedDaysService } from "../../catalog/index.js";
import { ClosedDayOrdersService } from "./closed-day-orders.service.js";
import { ShopFailuresService } from "./shop-failures.service.js";

/**
 * Feriados y otros días sin atención, para el administrador (RF-14 y RF-37). El dato es del
 * catálogo; la ruta está acá porque cerrar un día también cancela y devuelve sus pedidos.
 */
@AllowRoles("admin")
@Controller("closed-days")
export class ClosedDaysController {
  constructor(
    private readonly closedDaysService: ClosedDaysService,
    private readonly closedDayOrdersService: ClosedDayOrdersService,
    private readonly shopFailuresService: ShopFailuresService,
  ) {}

  @Get()
  async findAll(): Promise<ClosedDay[]> {
    return this.closedDaysService.findAll();
  }

  /** Cuántos pedidos se cancelarían, para avisarlo antes de confirmar. */
  @Get(":date/affected-orders")
  async countOrders(
    @Param("date", { schema: serviceDateSchema }) date: string,
  ): Promise<AffectedOrders> {
    return { orderCount: await this.closedDayOrdersService.count(date) };
  }

  @Put(":date")
  @HttpCode(HttpStatus.NO_CONTENT)
  async close(
    @Param("date", { schema: serviceDateSchema }) date: string,
    @Body({ schema: closedDayInputSchema }) { reason }: ClosedDayInput,
  ): Promise<void> {
    await this.closedDaysService.close({ date, reason });
    await this.shopFailuresService.settle(new Date());
  }

  @Delete(":date")
  @HttpCode(HttpStatus.NO_CONTENT)
  async reopen(@Param("date", { schema: serviceDateSchema }) date: string): Promise<void> {
    await this.closedDaysService.reopen(date);
  }
}

import {
  closedDayInputSchema,
  serviceDateSchema,
  type ClosedDay,
  type ClosedDayInput,
} from "@noon-kitchen/contracts";
import { Body, Controller, Delete, Get, HttpCode, Param, Put } from "@nestjs/common";
import { AllowRoles } from "../../../shared/auth/index.js";
import { ClosedDaysService } from "./closed-days.service.js";

const NO_CONTENT = 204;

/** Feriados y otros días sin atención, para el administrador (RF-14). */
@AllowRoles("admin")
@Controller("closed-days")
export class ClosedDaysController {
  constructor(private readonly closedDaysService: ClosedDaysService) {}

  @Get()
  async findAll(): Promise<ClosedDay[]> {
    return this.closedDaysService.findAll();
  }

  @Put(":date")
  @HttpCode(NO_CONTENT)
  async close(
    @Param("date", { schema: serviceDateSchema }) date: string,
    @Body({ schema: closedDayInputSchema }) { reason }: ClosedDayInput,
  ): Promise<void> {
    await this.closedDaysService.close({ date, reason });
  }

  @Delete(":date")
  @HttpCode(NO_CONTENT)
  async reopen(@Param("date", { schema: serviceDateSchema }) date: string): Promise<void> {
    await this.closedDaysService.reopen(date);
  }
}

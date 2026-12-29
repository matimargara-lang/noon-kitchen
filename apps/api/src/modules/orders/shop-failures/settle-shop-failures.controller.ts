import { Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { SchedulerOnly } from "../../../shared/auth/index.js";
import { ShopFailuresService } from "./shop-failures.service.js";

/** La tarea que en localhost dispara `start-tasks.ts` (D-16). */
@SchedulerOnly()
@Controller("tasks/settle-shop-failures")
export class SettleShopFailuresController {
  constructor(private readonly shopFailuresService: ShopFailuresService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  async run(): Promise<void> {
    await this.shopFailuresService.settle(new Date());
  }
}

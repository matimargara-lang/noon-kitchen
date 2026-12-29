import { Controller, HttpCode, Post } from "@nestjs/common";
import { SchedulerOnly } from "../../../shared/auth/index.js";
import { PickupsService } from "./pickups.service.js";

const NO_CONTENT = 204;

/** La tarea que marca los pedidos no retirados. En localhost la dispara `start-tasks.ts` (D-16). */
@SchedulerOnly()
@Controller("tasks/close-pickups")
export class ClosePickupsController {
  constructor(private readonly pickupsService: PickupsService) {}

  @Post()
  @HttpCode(NO_CONTENT)
  async run(): Promise<void> {
    await this.pickupsService.markNotPickedUp(new Date());
  }
}

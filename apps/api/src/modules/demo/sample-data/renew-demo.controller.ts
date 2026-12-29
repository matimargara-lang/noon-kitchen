import { Controller, HttpCode, Post } from "@nestjs/common";
import { SchedulerOnly } from "../../../shared/auth/index.js";
import { DemoDataService } from "./demo-data.service.js";

const NO_CONTENT = 204;

/** Renovación diaria de la demo (RF-81). Con `DEMO_MODE` apagado, esta ruta no existe. */
@SchedulerOnly()
@Controller("tasks/renew-demo")
export class RenewDemoController {
  constructor(private readonly demoDataService: DemoDataService) {}

  @Post()
  @HttpCode(NO_CONTENT)
  async run(): Promise<void> {
    await this.demoDataService.reset(new Date());
  }
}

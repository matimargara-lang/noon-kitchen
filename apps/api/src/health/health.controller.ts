import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import type { HealthStatus } from "@noon-kitchen/contracts";
import { HealthService } from "./health.service.js";

@Controller("health")
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  async check(): Promise<HealthStatus> {
    const health = await this.healthService.check();
    if (health.status !== "ok") {
      throw new ServiceUnavailableException(health);
    }
    return health;
  }
}

import type { DemoEmail } from "@noon-kitchen/contracts";
import { Controller, Get } from "@nestjs/common";
import { AllowRoles, CurrentUserId } from "../../../shared/auth/index.js";
import { DemoEmailsService } from "./demo-emails.service.js";

/** Con cualquier rol: al cambiar de rol, el visitante sigue viendo los suyos. */
@AllowRoles("customer", "kitchen", "counter", "admin")
@Controller("demo/emails")
export class DemoEmailsController {
  constructor(private readonly demoEmailsService: DemoEmailsService) {}

  @Get()
  async find(@CurrentUserId() userId: string): Promise<DemoEmail[]> {
    return this.demoEmailsService.findFor(userId);
  }
}

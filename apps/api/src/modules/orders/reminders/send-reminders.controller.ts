import { Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { SchedulerOnly } from "../../../shared/auth/index.js";
import { RemindersService } from "./reminders.service.js";

/** La tarea que en localhost dispara `start-tasks.ts` (D-16). */
@SchedulerOnly()
@Controller("tasks/send-reminders")
export class SendRemindersController {
  constructor(private readonly remindersService: RemindersService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  async run(): Promise<void> {
    await this.remindersService.sendDue(new Date());
  }
}

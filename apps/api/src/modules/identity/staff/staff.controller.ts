import {
  staffInvitationSchema,
  type StaffInvitation,
  type StaffMember,
} from "@noon-kitchen/contracts";
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from "@nestjs/common";
import { AllowRoles } from "../../../shared/auth/index.js";
import { StaffService } from "./staff.service.js";

const NO_CONTENT = 204;

/** Cuentas de mostrador y cocina, para el administrador (RF-04). */
@AllowRoles("admin")
@Controller("staff")
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Get()
  async list(): Promise<StaffMember[]> {
    return this.staffService.list();
  }

  @Post()
  @HttpCode(NO_CONTENT)
  async invite(@Body({ schema: staffInvitationSchema }) input: StaffInvitation): Promise<void> {
    await this.staffService.invite(input);
  }

  @Post(":id/invitation")
  @HttpCode(NO_CONTENT)
  async inviteAgain(@Param("id", ParseUUIDPipe) id: string): Promise<void> {
    await this.staffService.inviteAgain(id);
  }

  @Delete(":id")
  @HttpCode(NO_CONTENT)
  async remove(@Param("id", ParseUUIDPipe) id: string): Promise<void> {
    await this.staffService.remove(id);
  }
}

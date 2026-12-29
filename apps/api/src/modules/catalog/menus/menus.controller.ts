import {
  getShopDate,
  menuInputSchema,
  mondaySchema,
  type MenuInput,
  type WeeklyMenu,
} from "@noon-kitchen/contracts";
import { Body, Controller, Get, HttpCode, Param, Post, Put } from "@nestjs/common";
import { AllowRoles } from "../../../shared/auth/index.js";
import { MenusService } from "./menus.service.js";

const NO_CONTENT = 204;

/** Menú semanal, para el administrador (RF-11 y RF-12). Cada semana se identifica por su lunes. */
@AllowRoles("admin")
@Controller("menus/:monday")
export class MenusController {
  constructor(private readonly menusService: MenusService) {}

  @Get()
  async find(@Param("monday", { schema: mondaySchema }) monday: string): Promise<WeeklyMenu> {
    return this.menusService.find(monday);
  }

  @Put()
  @HttpCode(NO_CONTENT)
  async save(
    @Param("monday", { schema: mondaySchema }) monday: string,
    @Body({ schema: menuInputSchema }) input: MenuInput,
  ): Promise<void> {
    await this.menusService.save(monday, input, getShopDate(new Date()));
  }

  @Post("publish")
  @HttpCode(NO_CONTENT)
  async publish(@Param("monday", { schema: mondaySchema }) monday: string): Promise<void> {
    await this.menusService.publish(monday, getShopDate(new Date()));
  }
}

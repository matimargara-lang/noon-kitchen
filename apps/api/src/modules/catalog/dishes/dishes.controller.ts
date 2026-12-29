import {
  dishActivationSchema,
  dishInputSchema,
  type Dish,
  type DishActivation,
  type DishInput,
  type Tag,
} from "@noon-kitchen/contracts";
import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put } from "@nestjs/common";
import { AllowRoles } from "../../../shared/auth/index.js";
import { DishesService } from "./dishes.service.js";

const NO_CONTENT = 204;

/** Platos y etiquetas, para el administrador (RF-10). */
@AllowRoles("admin")
@Controller("dishes")
export class DishesController {
  constructor(private readonly dishesService: DishesService) {}

  @Get()
  async list(): Promise<Dish[]> {
    return this.dishesService.list();
  }

  @Get("tags")
  async listTags(): Promise<Tag[]> {
    return this.dishesService.listTags();
  }

  @Post()
  async create(@Body({ schema: dishInputSchema }) input: DishInput): Promise<{ id: string }> {
    return this.dishesService.create(input);
  }

  @Put(":id")
  @HttpCode(NO_CONTENT)
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body({ schema: dishInputSchema }) input: DishInput,
  ): Promise<void> {
    await this.dishesService.update(id, input);
  }

  @Put(":id/active")
  @HttpCode(NO_CONTENT)
  async setActive(
    @Param("id", ParseUUIDPipe) id: string,
    @Body({ schema: dishActivationSchema }) { isActive }: DishActivation,
  ): Promise<void> {
    await this.dishesService.setActive(id, isActive);
  }
}

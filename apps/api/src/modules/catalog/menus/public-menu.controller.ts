import { getShopDate, type MenuDay } from "@noon-kitchen/contracts";
import { Controller, Get } from "@nestjs/common";
import { Public } from "../../../shared/auth/index.js";
import { PublicMenuService } from "./public-menu.service.js";

/** Menú publicado, para cualquiera que entre a la web (RF-16). */
@Public()
@Controller("menu")
export class PublicMenuController {
  constructor(private readonly publicMenuService: PublicMenuService) {}

  @Get()
  async find(): Promise<MenuDay[]> {
    return this.publicMenuService.findFrom(getShopDate(new Date()));
  }
}

import type { ServerResponse } from "node:http";
import { Controller, Get, Param, ParseUUIDPipe, Res, StreamableFile } from "@nestjs/common";
import { Public } from "../../../shared/auth/index.js";
import { DishPhotosService } from "./dish-photos.service.js";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

/** Fotos de los platos, para cualquiera que vea el menú (RF-16). */
@Public()
@Controller("dish-photos")
export class DishPhotosController {
  constructor(private readonly dishPhotosService: DishPhotosService) {}

  @Get(":id")
  async find(
    @Param("id", ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) response: ServerResponse,
  ): Promise<StreamableFile> {
    const content = await this.dishPhotosService.find(id);
    // Una foto nueva tiene otra dirección: la que ya se bajó no se vuelve a pedir. Va después de
    // encontrarla, y no con @Header, para que el navegador no se guarde un «no existe» por un año.
    response.setHeader("Cache-Control", `public, max-age=${ONE_YEAR_SECONDS}, immutable`);
    // Que el navegador la trate como imagen y no adivine otra cosa por el contenido.
    response.setHeader("X-Content-Type-Options", "nosniff");
    return new StreamableFile(content, { type: "image/jpeg", length: content.length });
  }
}

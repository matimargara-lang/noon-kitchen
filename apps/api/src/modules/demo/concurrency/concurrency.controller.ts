import type { ConcurrencyResult } from "@noon-kitchen/contracts";
import { Controller, HttpCode, Post } from "@nestjs/common";
import { Public } from "../../../shared/auth/index.js";
import { ConcurrencyService } from "./concurrency.service.js";

const OK = 200;

/** Prueba de compras simultáneas (RF-84). No recibe nada: quien la lanza no elige qué se compra. */
@Public()
@Controller("demo/concurrency")
export class ConcurrencyController {
  constructor(private readonly concurrencyService: ConcurrencyService) {}

  @Post()
  @HttpCode(OK)
  async run(): Promise<ConcurrencyResult> {
    return this.concurrencyService.run(new Date());
  }
}

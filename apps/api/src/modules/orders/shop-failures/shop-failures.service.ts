import { Injectable } from "@nestjs/common";
import { EmailOutbox } from "../../notifications/index.js";
import { RefundsService } from "../../payments/index.js";
import { ClosedDayOrdersService } from "./closed-day-orders.service.js";
import { MissingMealsService } from "./missing-meals.service.js";

/** Lo que hay que resolver cuando el local no puede cumplir con lo que vendió. */
@Injectable()
export class ShopFailuresService {
  constructor(
    private readonly closedDayOrdersService: ClosedDayOrdersService,
    private readonly emailOutbox: EmailOutbox,
    private readonly missingMealsService: MissingMealsService,
    private readonly refundsService: RefundsService,
  ) {}

  /**
   * Compara lo que se vendió con lo que el local puede cumplir, y resuelve la diferencia. Corre al
   * cerrar un día o marcar un plato, y también como tarea repetible (D-16): así alcanza a quien
   * terminó de pagar justo después, a quien no eligió a tiempo y a lo que quedó por la mitad.
   */
  async settle(now: Date): Promise<void> {
    // Primero los días cerrados: a esos pedidos ya no hace falta preguntarles por un plato.
    await this.closedDayOrdersService.cancelAll(now);
    await this.missingMealsService.attend(now);
    await this.refundsService.sendPending();
    await this.emailOutbox.sendPending(now);
  }
}

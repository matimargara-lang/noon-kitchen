import { Global, Module } from "@nestjs/common";
import { IGNORES_PICKUP_HOURS } from "../orders/index.js";

/**
 * Permite entregar cualquier día y a cualquier hora (D-56). Es global porque `orders` no puede
 * importarlo: no sabe que la demo existe.
 */
@Global()
@Module({
  providers: [{ provide: IGNORES_PICKUP_HOURS, useValue: true }],
  exports: [IGNORES_PICKUP_HOURS],
})
export class AnytimePickupModule {}

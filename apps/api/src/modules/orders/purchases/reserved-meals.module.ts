import { Global, Module } from "@nestjs/common";
import { RESERVED_MEALS } from "../../catalog/index.js";
import { OrderReservedMeals } from "./order-reserved-meals.js";

/**
 * Le da al catálogo lo que pide por su interfaz. Es global porque el catálogo no puede importarlo:
 * la dependencia entre los módulos va en un solo sentido, de `orders` a `catalog`.
 */
@Global()
@Module({
  providers: [{ provide: RESERVED_MEALS, useClass: OrderReservedMeals }],
  exports: [RESERVED_MEALS],
})
export class ReservedMealsModule {}

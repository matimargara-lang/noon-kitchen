import { Global, Module } from "@nestjs/common";
import { TAKEN_MEALS } from "../../catalog/index.js";
import { OrderTakenMeals } from "./order-taken-meals.js";

/**
 * Le da al catálogo lo que pide por su interfaz. Es global porque el catálogo no puede importarlo:
 * la dependencia entre los módulos va en un solo sentido, de `orders` a `catalog`.
 */
@Global()
@Module({
  providers: [{ provide: TAKEN_MEALS, useClass: OrderTakenMeals }],
  exports: [TAKEN_MEALS],
})
export class TakenMealsModule {}

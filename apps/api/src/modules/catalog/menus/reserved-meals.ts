import type { DatabaseReader } from "../../../shared/database/index.js";

/** Token para pedirle a NestJS quién sabe cuánto se reservó: `@Inject(RESERVED_MEALS)`. */
export const RESERVED_MEALS = Symbol("RESERVED_MEALS");

/**
 * Lo que el catálogo necesita saber de los pedidos. Lo define acá y lo implementa `orders`:
 * así el catálogo descuenta lo reservado sin depender de ese módulo (inversión de dependencias).
 */
export interface ReservedMeals {
  /**
   * Viandas ocupadas de cada plato del día. Uno que solo tuvo pedidos cancelados aparece con 0;
   * uno que nunca se pidió no aparece.
   */
  count: (
    source: DatabaseReader,
    dailyDishIds: string[],
    now: Date,
  ) => Promise<Map<string, number>>;
}

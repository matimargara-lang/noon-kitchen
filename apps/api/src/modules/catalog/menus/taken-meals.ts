import type { DatabaseReader } from "../../../shared/database/index.js";

/** Token para pedirle a NestJS quién sabe cuántas viandas se ocuparon: `@Inject(TAKEN_MEALS)`. */
export const TAKEN_MEALS = Symbol("TAKEN_MEALS");

/** Viandas de un plato del día que ya tienen dueño. */
export interface TakenCount {
  /** En pedidos web. */
  reserved: number;
  /** En ventas de mostrador. */
  sold: number;
}

/**
 * Lo que el catálogo necesita saber de los pedidos y las ventas. Lo define acá y lo implementa
 * `orders`: así descuenta lo ocupado sin depender de ese módulo (inversión de dependencias).
 */
export interface TakenMeals {
  /**
   * Viandas ocupadas de cada plato del día. Uno que solo tuvo pedidos cancelados aparece con 0;
   * uno que nunca se pidió ni se vendió no aparece.
   */
  count: (
    source: DatabaseReader,
    dailyDishIds: string[],
    now: Date,
  ) => Promise<Map<string, TakenCount>>;
}

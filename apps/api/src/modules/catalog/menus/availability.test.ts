import { expect, it } from "vitest";
import { getCounterAvailability, getMealsForCounter, getWebAvailability } from "./availability.js";

const SETTINGS = { counterPercent: 30 };

it.each([
  { reserved: 0, sold: 0, web: 14, counter: 20 },
  { reserved: 4, sold: 0, web: 10, counter: 16 },
  // El mostrador vende lo que tenía guardado: la web no pierde nada.
  { reserved: 4, sold: 6, web: 10, counter: 10 },
  // Vende 2 más que lo guardado: salen de las que la web no reservó.
  { reserved: 4, sold: 8, web: 8, counter: 8 },
  { reserved: 14, sold: 0, web: 0, counter: 6 },
  { reserved: 14, sold: 6, web: 0, counter: 0 },
])(
  "de 20, con $reserved reservadas y $sold vendidas: $web para la web y $counter para el mostrador",
  ({ reserved, sold, web, counter }) => {
    expect(getWebAvailability({ stock: 20, reserved, sold }, SETTINGS)).toBe(web);
    expect(getCounterAvailability({ stock: 20, reserved, sold })).toBe(counter);
  },
);

it("para el mostrador se preparan las guardadas, o las vendidas si fueron más", () => {
  expect(getMealsForCounter({ stock: 20, reserved: 4, sold: 2 }, SETTINGS)).toBe(6);
  expect(getMealsForCounter({ stock: 20, reserved: 4, sold: 8 }, SETTINGS)).toBe(8);
});

it("no se prepara más que el stock aunque el porcentaje haya subido", () => {
  expect(getMealsForCounter({ stock: 20, reserved: 14, sold: 0 }, { counterPercent: 50 })).toBe(6);
});

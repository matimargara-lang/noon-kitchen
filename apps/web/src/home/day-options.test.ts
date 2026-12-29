import type { MenuDay, OfferedDish, Tag } from "@noon-kitchen/contracts";
import { expect, it } from "vitest";
import { describeDayOption, findDateWithDishes, findWeeks, toDayOption } from "./day-options.js";

const GLUTEN: Tag = { id: "gluten", name: "Gluten", type: "allergen" };
const PIE = createDish("Tarta", [GLUTEN]);
const CHICKEN = createDish("Pollo", []);

function createDish(name: string, tags: Tag[]): OfferedDish {
  return { id: name, name, description: "", photoId: null, price: "8000.00", available: 5, tags };
}

function createDay(day: Partial<MenuDay>): MenuDay {
  return { date: "2027-01-04", closedReason: null, dishes: [PIE, CHICKEN], ...day };
}

it("cuenta todos los platos del día si no hay filtros", () => {
  expect(describeDayOption(toDayOption(createDay({}), []))).toBe("2 platos");
});

it("cuenta solo los platos que cumplen con los filtros", () => {
  expect(describeDayOption(toDayOption(createDay({}), [GLUTEN]))).toBe("1 plato");
});

it("un día sin atención dice que está cerrado aunque tenga platos cargados", () => {
  const day = createDay({ closedReason: "Feriado" });

  expect(describeDayOption(toDayOption(day, []))).toBe("Cerrado");
});

it("cada flecha lleva al primer día con platos de esa semana", () => {
  const options = [
    toDayOption(createDay({ date: "2027-01-08" }), []),
    toDayOption(createDay({ date: "2027-01-11", closedReason: "Feriado" }), []),
    toDayOption(createDay({ date: "2027-01-12" }), []),
  ];

  expect(findWeeks(options, "2027-01-08")).toEqual({
    monday: "2027-01-04",
    previousDate: null,
    nextDate: "2027-01-12",
  });
  expect(findWeeks(options, "2027-01-12")).toEqual({
    monday: "2027-01-11",
    previousDate: "2027-01-08",
    nextDate: null,
  });
});

it("saltea las semanas sin publicar", () => {
  const options = ["2027-01-04", "2027-01-18"].map((date) => toDayOption(createDay({ date }), []));

  expect(findWeeks(options, "2027-01-04").nextDate).toBe("2027-01-18");
});

it("propone el próximo día con platos y, si no hay, uno anterior", () => {
  const options = [
    toDayOption(createDay({ date: "2027-01-04" }), []),
    toDayOption(createDay({ date: "2027-01-05", dishes: [] }), []),
    toDayOption(createDay({ date: "2027-01-06" }), []),
    toDayOption(createDay({ date: "2027-01-07", dishes: [] }), []),
  ];

  expect(findDateWithDishes(options, "2027-01-05")).toBe("2027-01-06");
  expect(findDateWithDishes(options, "2027-01-07")).toBe("2027-01-04");
});

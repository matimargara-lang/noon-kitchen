import { expect, it } from "vitest";
import { describeResult } from "./describe-result.js";

function resultWith(...outcomes: boolean[]) {
  return {
    dishName: "Tarta de verdura",
    attempts: outcomes.map((isConfirmed, index) => ({
      buyer: index + 1,
      isConfirmed,
      milliseconds: 10,
    })),
  };
}

it("dice quién se la llevó y qué pasó con los demás", () => {
  expect(describeResult(resultWith(false, true, false))).toEqual({
    title: "Se la llevó la persona 2",
    detail:
      "Pagó «Tarta de verdura» y su pedido quedó confirmado. A las otras 2 les avisamos que se agotó, sin cobrarles.",
  });
});

it("no esconde que se vendió de más", () => {
  expect(describeResult(resultWith(true, true, false)).title).toBe("Se vendió 2 veces");
});

it("explica que no la consiguió nadie", () => {
  expect(describeResult(resultWith(false, false)).title).toBe("Nadie se la llevó");
});

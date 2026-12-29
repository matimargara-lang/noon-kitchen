import { expect, it } from "vitest";
import { hasSchedulerKey } from "./scheduler-key.js";

const KEY = "clave-de-las-tareas";

it("acepta la clave de las tareas", () => {
  expect(hasSchedulerKey({ authorization: "Bearer clave-de-las-tareas" }, KEY)).toBe(true);
});

it("rechaza un pedido sin clave o con otra", () => {
  expect(hasSchedulerKey({}, KEY)).toBe(false);
  expect(hasSchedulerKey({ authorization: "Bearer otra-clave" }, KEY)).toBe(false);
  expect(hasSchedulerKey({ authorization: KEY }, KEY)).toBe(false);
});

it("sin una clave configurada no pasa nadie", () => {
  expect(hasSchedulerKey({ authorization: "Bearer undefined" }, undefined)).toBe(false);
});

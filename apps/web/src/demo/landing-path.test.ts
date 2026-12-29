import { expect, it } from "vitest";
import { getLandingPath } from "./landing-path.js";

it("sigue adonde se quería ir si la pantalla es de ese rol", () => {
  expect(getLandingPath("customer", "/compra")).toBe("/compra");
  expect(getLandingPath("admin", "/admin/local")).toBe("/admin/local");
  expect(getLandingPath("counter", "/mostrador")).toBe("/mostrador");
});

it("si es de otro rol, va a la pantalla principal del elegido", () => {
  expect(getLandingPath("customer", "/admin/menu")).toBe("/");
  expect(getLandingPath("admin", "/compra")).toBe("/admin/menu");
  expect(getLandingPath("counter", "/")).toBe("/mostrador");
  expect(getLandingPath("customer", "/mostrador")).toBe("/");
});

import { expect, it } from "vitest";
import { readEnv } from "./env.js";

const DATABASE_URL = "postgresql://noon:secreto@localhost:5432/noon_kitchen";
const BETTER_AUTH_SECRET = "clave-solo-para-los-tests-0123456789";

it("usa las direcciones de desarrollo si no se indican otras", () => {
  expect(readEnv({ DATABASE_URL, BETTER_AUTH_SECRET })).toMatchObject({
    API_PORT: 3000,
    WEB_URL: "http://localhost:5173",
  });
});

it("no arranca con una clave de sesión corta", () => {
  expect(() => readEnv({ DATABASE_URL, BETTER_AUTH_SECRET: "corta" })).toThrow(
    "BETTER_AUTH_SECRET",
  );
});

it("no arranca sin la dirección de la base y dice cuál falta", () => {
  expect(() => readEnv({})).toThrow("DATABASE_URL");
});

it("no muestra el valor de una variable inválida", () => {
  expect(() => readEnv({ DATABASE_URL: "mysql://noon:secreto@localhost/db" })).toThrow(
    /^(?!.*secreto).*DATABASE_URL/,
  );
});

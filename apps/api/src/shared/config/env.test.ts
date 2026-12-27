import { expect, it } from "vitest";
import { readEnv } from "./env.js";

const DATABASE_URL = "postgresql://noon:secreto@localhost:5432/noon_kitchen";

it("usa el puerto 3000 si no se indica otro", () => {
  expect(readEnv({ DATABASE_URL })).toEqual({ DATABASE_URL, API_PORT: 3000 });
});

it("no arranca sin la dirección de la base y dice cuál falta", () => {
  expect(() => readEnv({})).toThrow("DATABASE_URL");
});

it("no muestra el valor de una variable inválida", () => {
  expect(() => readEnv({ DATABASE_URL: "mysql://noon:secreto@localhost/db" })).toThrow(
    /^(?!.*secreto).*DATABASE_URL/,
  );
});

import { afterAll, beforeAll, expect, it } from "vitest";
import { startTestApp, type TestApp } from "./test-app.js";

const ADDRESS = "203.0.113.7";

let app: TestApp;

beforeAll(async () => {
  app = await startTestApp("intentos");
});

afterAll(async () => {
  await app.close();
});

/** Prueba una contraseña equivocada desde esa dirección. */
async function guessPassword(address: string): Promise<number> {
  const response = await app.request("auth/sign-in/email", {
    method: "POST",
    address,
    body: { email: "admin.intentos@ejemplo.com", password: "adivinada" },
  });
  return response.status;
}

it("frena al cuarto intento seguido, y solo a esa dirección", async () => {
  const statuses = [
    await guessPassword(ADDRESS),
    await guessPassword(ADDRESS),
    await guessPassword(ADDRESS),
    await guessPassword(ADDRESS),
  ];

  expect(statuses).toEqual([401, 401, 401, 429]);
  expect(await guessPassword("203.0.113.8")).toBe(401);
});

it("no se pueden probar más contraseñas mandándolas todas a la vez", async () => {
  const guesses = Array.from({ length: 10 }, () => guessPassword("203.0.113.9"));

  const statuses = await Promise.all(guesses);

  expect(statuses.filter((status) => status === 401)).toHaveLength(3);
});

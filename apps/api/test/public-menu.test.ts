import type { MenuDay } from "@noon-kitchen/contracts";
import { afterAll, beforeAll, expect, it } from "vitest";
import { PublicMenuService } from "../src/modules/catalog/menus/public-menu.service.js";
import { getWebAvailability } from "../src/modules/catalog/menus/web-availability.js";
import { createPhoto, startTestApp, type TestApp } from "./test-app.js";

// Los demás archivos comparten la base: estas semanas, lejanas, solo se usan acá.
const PUBLISHED_WEEK = "2090-01-02";
const DRAFT_WEEK = "2090-01-09";

let app: TestApp;

beforeAll(async () => {
  app = await startTestApp("menu-publico");
  const saladId = await createDish("Ensalada pública");
  const retiredId = await createDish("Plato retirado");
  const items = [
    { date: "2090-01-03", dishId: saladId, price: "8000", stock: 20 },
    { date: "2090-01-03", dishId: retiredId, price: "8000", stock: 20 },
    { date: "2090-01-04", dishId: saladId, price: "8000", stock: 20 },
  ];
  await send("PUT", `menus/${PUBLISHED_WEEK}`, { items });
  await send("POST", `menus/${PUBLISHED_WEEK}/publish`);
  await send("PUT", `menus/${DRAFT_WEEK}`, {
    items: [{ date: DRAFT_WEEK, dishId: saladId, price: "8000", stock: 20 }],
  });
  await send("PUT", "closed-days/2090-01-04", { reason: "Vacaciones" });
  await send("PUT", `dishes/${retiredId}/active`, { isActive: false });
});

afterAll(async () => {
  await app.close();
});

async function send(method: string, path: string, body?: object): Promise<Response> {
  const response = await app.request(path, { method, body, cookie: app.adminCookie });
  if (!response.ok) throw new Error(`${method} ${path} respondió ${response.status}.`);
  return response;
}

async function createDish(name: string): Promise<string> {
  const response = await send("POST", "dishes", {
    name,
    description: "Casera.",
    allergens: { kind: "none" },
    dietTagIds: [],
    photo: createPhoto(0),
  });
  return ((await response.json()) as { id: string }).id;
}

function findFrom(today: string): Promise<MenuDay[]> {
  return app.get(PublicMenuService).findFrom(today);
}

it("ofrece lo que puede vender la web, sin informar el stock ni los platos dados de baja", async () => {
  const [tuesday] = await findFrom("2090-01-03");

  expect(tuesday?.dishes).toEqual([
    {
      id: expect.any(String) as string,
      name: "Ensalada pública",
      description: "Casera.",
      photoId: expect.any(String) as string,
      price: "8000.00",
      available: 14,
      tags: [],
    },
  ]);
});

it("muestra por qué un día está cerrado, y no sus platos", async () => {
  const [wednesday] = await findFrom("2090-01-04");

  expect(wednesday).toEqual({ date: "2090-01-04", closedReason: "Vacaciones", dishes: [] });
});

it("no incluye días que ya pasaron ni semanas en borrador", async () => {
  const dates = (await findFrom("2090-01-04")).map((day) => day.date);

  expect(dates).toEqual(["2090-01-04", "2090-01-05", "2090-01-06"]);
});

it("se puede ver sin iniciar sesión", async () => {
  expect((await app.request("menu")).status).toBe(200);
});

it.each([
  [20, 14],
  [15, 10],
  [10, 7],
  [1, 0],
  [0, 0],
])("con %i viandas, la web puede vender %i", (stock, available) => {
  expect(getWebAvailability(stock)).toBe(available);
});

import type { WeeklyMenu } from "@noon-kitchen/contracts";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { dishes } from "../src/modules/catalog/dishes/dishes.schema.js";
import { DATABASE, type Database } from "../src/shared/database/index.js";
import { createPhoto, startTestApp, type TestApp } from "./test-app.js";

/** Lunes al mediodía en el local. Fijo, para que los tests no venzan con el calendario. */
const NOW = new Date("2026-12-28T15:00:00Z");

let app: TestApp;
let saladId: string;
let pieId: string;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  app = await startTestApp("menus");
  saladId = await createDish("Ensalada");
  pieId = await createDish("Tarta");
});

beforeEach(() => {
  vi.setSystemTime(NOW);
});

afterAll(async () => {
  await app.close();
  vi.useRealTimers();
});

async function createDish(name: string): Promise<string> {
  const response = await app.request("dishes", {
    method: "POST",
    body: {
      name,
      description: "Casera.",
      allergens: { kind: "none" },
      dietTagIds: [],
      photo: createPhoto(0),
    },
    cookie: app.adminCookie,
  });
  return ((await response.json()) as { id: string }).id;
}

/** Un plato cargado antes de que la foto fuera obligatoria: la API ya no deja crear uno así. */
async function createDishWithoutPhoto(name: string): Promise<string> {
  const [dish] = await app
    .get<Database>(DATABASE)
    .insert(dishes)
    .values({ name, description: "Casera." })
    .returning({ id: dishes.id });
  return dish?.id ?? "";
}

function saveMenu(monday: string, items: object[]): Promise<Response> {
  return app.request(`menus/${monday}`, {
    method: "PUT",
    body: { items },
    cookie: app.adminCookie,
  });
}

function publish(monday: string): Promise<Response> {
  return app.request(`menus/${monday}/publish`, { method: "POST", cookie: app.adminCookie });
}

async function findMenu(monday: string): Promise<WeeklyMenu> {
  const response = await app.request(`menus/${monday}`, { cookie: app.adminCookie });
  return (await response.json()) as WeeklyMenu;
}

it("guarda un borrador con un precio y un stock para cada día", async () => {
  await saveMenu("2027-01-04", [
    { date: "2027-01-04", dishId: saladId, price: "8000", stock: 20 },
    { date: "2027-01-05", dishId: saladId, price: "8500.50", stock: 15 },
  ]);

  expect(await findMenu("2027-01-04")).toMatchObject({
    monday: "2027-01-04",
    publishedAt: null,
    items: [
      { date: "2027-01-04", dishId: saladId, price: "8000.00", stock: 20 },
      { date: "2027-01-05", dishId: saladId, price: "8500.50", stock: 15 },
    ],
  });
});

it("saca del borrador lo que ya no está al guardarlo de nuevo", async () => {
  await saveMenu("2027-01-11", [{ date: "2027-01-11", dishId: saladId, price: "8000", stock: 20 }]);
  await saveMenu("2027-01-11", [{ date: "2027-01-12", dishId: pieId, price: "7000", stock: 5 }]);

  const { items } = await findMenu("2027-01-11");
  expect(items).toHaveLength(1);
  expect(items[0]).toMatchObject({ date: "2027-01-12", dishId: pieId });
});

it("cambia el precio y el stock de un menú publicado sin reemplazar sus platos", async () => {
  await saveMenu("2027-01-18", [{ date: "2027-01-18", dishId: saladId, price: "800", stock: 20 }]);
  expect((await publish("2027-01-18")).status).toBe(204);
  const [before] = (await findMenu("2027-01-18")).items;

  await saveMenu("2027-01-18", [
    { date: "2027-01-18", dishId: saladId, price: "8000", stock: 30 },
    { date: "2027-01-19", dishId: pieId, price: "7000", stock: 5 },
  ]);

  const menu = await findMenu("2027-01-18");
  expect(menu.publishedAt).not.toBeNull();
  expect(menu.items).toHaveLength(2);
  expect(menu.items[0]).toEqual({ ...before, price: "8000.00", stock: 30 });
});

it("no deja sin platos un menú publicado, ni lo publica dos veces", async () => {
  await saveMenu("2027-02-15", [{ date: "2027-02-15", dishId: pieId, price: "7000", stock: 5 }]);
  await publish("2027-02-15");

  expect((await saveMenu("2027-02-15", [])).status).toBe(409);
  expect((await publish("2027-02-15")).status).toBe(409);
  expect((await findMenu("2027-02-15")).items).toHaveLength(1);
});

it("deja corregir un menú publicado que tiene un plato dado de baja, pero no sumarlo a otro", async () => {
  const stewId = await createDish("Guiso");
  await saveMenu("2027-02-22", [{ date: "2027-02-22", dishId: stewId, price: "900", stock: 5 }]);
  await publish("2027-02-22");
  await app.request(`dishes/${stewId}/active`, {
    method: "PUT",
    body: { isActive: false },
    cookie: app.adminCookie,
  });

  const fixed = await saveMenu("2027-02-22", [
    { date: "2027-02-22", dishId: stewId, price: "9000", stock: 5 },
  ]);
  const added = await saveMenu("2027-03-01", [
    { date: "2027-03-01", dishId: stewId, price: "9000", stock: 5 },
  ]);

  expect(fixed.status).toBe(204);
  expect(added.status).toBe(400);
});

it("no publica un menú vacío", async () => {
  expect((await publish("2027-01-25")).status).toBe(409);
});

it("no publica un plato que se dio de baja después de guardar el borrador", async () => {
  const soupId = await createDish("Sopa");
  await saveMenu("2027-02-01", [{ date: "2027-02-01", dishId: soupId, price: "6000", stock: 8 }]);
  await app.request(`dishes/${soupId}/active`, {
    method: "PUT",
    body: { isActive: false },
    cookie: app.adminCookie,
  });

  const response = await publish("2027-02-01");

  expect(response.status).toBe(409);
  expect(await response.text()).toContain("«Sopa» está dado de baja");
});

it("deja un plato sin foto en un borrador, pero no lo publica", async () => {
  const id = await createDishWithoutPhoto("Locro");
  const item = { date: "2027-03-08", dishId: id, price: "9000", stock: 5 };

  expect((await saveMenu("2027-03-08", [item])).status).toBe(204);
  const response = await publish("2027-03-08");

  expect(response.status).toBe(409);
  expect(await response.text()).toContain("A «Locro» le falta la foto");
});

it("no suma un plato sin foto a un menú que ya se publicó", async () => {
  const id = await createDishWithoutPhoto("Humita");
  const salad = { date: "2027-03-15", dishId: saladId, price: "8000", stock: 5 };
  await saveMenu("2027-03-15", [salad]);
  await publish("2027-03-15");

  const response = await saveMenu("2027-03-15", [salad, { ...salad, dishId: id }]);

  expect(response.status).toBe(409);
});

it("con la semana empezada cambia los días que quedan y conserva los que pasaron", async () => {
  await saveMenu("2026-12-28", [
    { date: "2026-12-28", dishId: saladId, price: "8000", stock: 20 },
    { date: "2026-12-31", dishId: saladId, price: "8000", stock: 20 },
  ]);
  vi.setSystemTime(new Date("2026-12-30T15:00:00Z"));

  const past = await saveMenu("2026-12-28", [
    { date: "2026-12-29", dishId: pieId, price: "7000", stock: 5 },
  ]);
  const left = await saveMenu("2026-12-28", [
    { date: "2026-12-30", dishId: pieId, price: "7000", stock: 5 },
  ]);

  expect(past.status).toBe(400);
  expect(left.status).toBe(204);
  expect((await findMenu("2026-12-28")).items).toMatchObject([
    { date: "2026-12-28", dishId: saladId },
    { date: "2026-12-30", dishId: pieId },
  ]);
});

it("no publica una semana a la que solo le quedan platos de días que pasaron", async () => {
  await saveMenu("2026-12-28", [{ date: "2026-12-28", dishId: pieId, price: "7000", stock: 5 }]);
  vi.setSystemTime(new Date("2026-12-29T15:00:00Z"));

  // Lo del lunes se conserva, y para los días que quedan no hay nada.
  expect((await saveMenu("2026-12-28", [])).status).toBe(204);
  expect((await publish("2026-12-28")).status).toBe(409);
});

it("no guarda ni publica una semana que ya terminó", async () => {
  const item = { date: "2026-11-02", dishId: saladId, price: "8000", stock: 20 };

  const saved = await saveMenu("2026-11-02", [item]);

  expect(saved.status).toBe(409);
  expect(await saved.text()).toContain("ya terminó");
  expect((await publish("2026-11-02")).status).toBe(409);
  expect((await findMenu("2026-11-02")).items).toEqual([]);
});

it("rechaza un día que no es de esa semana, como un sábado", async () => {
  const response = await saveMenu("2027-02-08", [
    { date: "2027-02-13", dishId: saladId, price: "8000", stock: 20 },
  ]);

  expect(response.status).toBe(400);
});

it("rechaza una semana que no empieza un lunes", async () => {
  expect((await saveMenu("2027-02-09", [])).status).toBe(400);
});

it("solo deja entrar al administrador", async () => {
  const response = await app.request("menus/2027-01-04", { cookie: app.customerCookie });

  expect(response.status).toBe(403);
});

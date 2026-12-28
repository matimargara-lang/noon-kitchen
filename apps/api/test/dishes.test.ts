import type { Dish, Tag } from "@noon-kitchen/contracts";
import { afterAll, beforeAll, expect, it } from "vitest";
import { startTestApp, type TestApp } from "./test-app.js";

let app: TestApp;
let request: TestApp["request"];
let adminCookie: string;
let glutenId: string;
let milkId: string;
let vegetarianId: string;

beforeAll(async () => {
  app = await startTestApp("platos");
  ({ request, adminCookie } = app);

  const response = await request("dishes/tags", { cookie: adminCookie });
  const tags = (await response.json()) as Tag[];
  glutenId = tags.find((tag) => tag.name === "Gluten")?.id ?? "";
  milkId = tags.find((tag) => tag.name === "Leche")?.id ?? "";
  vegetarianId = tags.find((tag) => tag.name === "Vegetariano")?.id ?? "";
});

afterAll(async () => {
  await app.close();
});

const SALAD = {
  name: "Ensalada de estación",
  description: "Hojas verdes y tomate.",
  allergens: { kind: "none" },
  dietTagIds: [],
};

async function createDish(body: object): Promise<string> {
  const response = await request("dishes", { method: "POST", body, cookie: adminCookie });
  return ((await response.json()) as { id: string }).id;
}

async function findDish(id: string): Promise<Dish | undefined> {
  const response = await request("dishes", { cookie: adminCookie });
  return ((await response.json()) as Dish[]).find((dish) => dish.id === id);
}

it("crea un plato con sus alérgenos y su dieta", async () => {
  const id = await createDish({
    name: "Tarta de verdura",
    description: "Con masa casera.",
    allergens: { kind: "contains", tagIds: [glutenId, milkId] },
    dietTagIds: [vegetarianId],
  });

  expect(await findDish(id)).toEqual({
    id,
    name: "Tarta de verdura",
    description: "Con masa casera.",
    isActive: true,
    tags: [
      { id: glutenId, name: "Gluten", type: "allergen" },
      { id: milkId, name: "Leche", type: "allergen" },
      { id: vegetarianId, name: "Vegetariano", type: "diet" },
    ],
  });
});

it("no guarda un plato que no dice nada sobre los alérgenos", async () => {
  const response = await request("dishes", {
    method: "POST",
    body: { ...SALAD, name: "Olvidada", allergens: undefined },
    cookie: adminCookie,
  });

  expect(response.status).toBe(400);
  expect(await response.text()).toContain("Indicá los alérgenos");
});

it("no acepta una dieta en lugar de un alérgeno, ni guarda el plato a medias", async () => {
  const response = await request("dishes", {
    method: "POST",
    body: {
      ...SALAD,
      name: "A medias",
      allergens: { kind: "contains", tagIds: [vegetarianId] },
    },
    cookie: adminCookie,
  });

  expect(response.status).toBe(400);
  const list = await request("dishes", { cookie: adminCookie });
  expect(await list.text()).not.toContain("A medias");
});

it("reemplaza las etiquetas al editar", async () => {
  const id = await createDish({ ...SALAD, allergens: { kind: "contains", tagIds: [milkId] } });

  const response = await request(`dishes/${id}`, {
    method: "PUT",
    body: { ...SALAD, name: "Ensalada nueva", allergens: { kind: "none" } },
    cookie: adminCookie,
  });

  expect(response.status).toBe(204);
  expect(await findDish(id)).toMatchObject({ name: "Ensalada nueva", tags: [] });
});

it("da de baja un plato sin borrarlo", async () => {
  const id = await createDish(SALAD);

  await request(`dishes/${id}/active`, {
    method: "PUT",
    body: { isActive: false },
    cookie: adminCookie,
  });

  expect(await findDish(id)).toMatchObject({ isActive: false });
});

it("avisa si el plato no existe", async () => {
  const response = await request("dishes/00000000-0000-4000-8000-000000000000", {
    method: "PUT",
    body: SALAD,
    cookie: adminCookie,
  });

  expect(response.status).toBe(404);
});

it("no deja crear platos a un cliente ni a quien no inició sesión", async () => {
  const asCustomer = await request("dishes", {
    method: "POST",
    body: SALAD,
    cookie: app.customerCookie,
  });
  const asVisitor = await request("dishes", { method: "POST", body: SALAD });

  expect(asCustomer.status).toBe(403);
  expect(asVisitor.status).toBe(401);
});

it("rechaza un cambio pedido desde otra web, aunque lleve la cookie del administrador", async () => {
  const response = await request("dishes", {
    method: "POST",
    body: SALAD,
    cookie: adminCookie,
    origin: "https://sitio-del-atacante.com",
  });

  expect(response.status).toBe(403);
});

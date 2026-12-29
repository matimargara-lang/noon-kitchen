import type { PickupSettings } from "@noon-kitchen/contracts";
import { afterAll, beforeAll, expect, it } from "vitest";
import { startTestApp, type TestApp } from "./test-app.js";

let app: TestApp;

beforeAll(async () => {
  app = await startTestApp("turnos");
});

afterAll(async () => {
  await app.close();
});

const INITIAL: PickupSettings = {
  opensAt: "11:30",
  closesAt: "15:00",
  slotMinutes: 15,
  slotCapacity: 4,
};

async function find(): Promise<unknown> {
  const response = await app.request("pickup-settings", { cookie: app.adminCookie });
  return response.json();
}

function save(settings: object, cookie = app.adminCookie): Promise<Response> {
  return app.request("pickup-settings", { method: "PUT", body: settings, cookie });
}

it("empieza con el horario del local y guarda los cambios", async () => {
  expect(await find()).toEqual(INITIAL);

  const changed = { opensAt: "12:00", closesAt: "15:30", slotMinutes: 30, slotCapacity: 3 };
  expect((await save(changed)).status).toBe(204);

  expect(await find()).toEqual(changed);
});

it("rechaza una duración que deja un turno incompleto", async () => {
  expect((await save({ ...INITIAL, slotMinutes: 20 })).status).toBe(400);
});

it("solo deja cambiar los turnos al administrador", async () => {
  expect((await save(INITIAL, app.customerCookie)).status).toBe(403);
});

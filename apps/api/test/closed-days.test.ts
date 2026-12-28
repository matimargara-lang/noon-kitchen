import type { ClosedDay } from "@noon-kitchen/contracts";
import { afterAll, beforeAll, expect, it } from "vitest";
import { startTestApp, type TestApp } from "./test-app.js";

let app: TestApp;

beforeAll(async () => {
  app = await startTestApp("calendario");
});

afterAll(async () => {
  await app.close();
});

function close(date: string, reason: string): Promise<Response> {
  return app.request(`closed-days/${date}`, {
    method: "PUT",
    body: { reason },
    cookie: app.adminCookie,
  });
}

function reopen(date: string): Promise<Response> {
  return app.request(`closed-days/${date}`, { method: "DELETE", cookie: app.adminCookie });
}

async function findReason(date: string): Promise<string | undefined> {
  const response = await app.request("closed-days", { cookie: app.adminCookie });
  const closedDays = (await response.json()) as ClosedDay[];
  return closedDays.find((day) => day.date === date)?.reason;
}

it("cierra un día y lo vuelve a abrir", async () => {
  expect((await close("2027-05-25", "Feriado nacional")).status).toBe(204);
  expect(await findReason("2027-05-25")).toBe("Feriado nacional");

  expect((await reopen("2027-05-25")).status).toBe(204);
  expect(await findReason("2027-05-25")).toBeUndefined();
});

it("cambia el motivo al cerrar de nuevo el mismo día", async () => {
  await close("2027-07-09", "Feriado");
  await close("2027-07-09", "Día de la Independencia");

  expect(await findReason("2027-07-09")).toBe("Día de la Independencia");
});

it("no falla al abrir un día que no estaba cerrado", async () => {
  expect((await reopen("2027-03-10")).status).toBe(204);
});

it("rechaza un sábado", async () => {
  expect((await close("2027-05-29", "Feriado")).status).toBe(400);
});

it("solo deja cerrar días al administrador", async () => {
  const response = await app.request("closed-days/2027-06-01", {
    method: "PUT",
    body: { reason: "Broma" },
    cookie: app.customerCookie,
  });

  expect(response.status).toBe(403);
  expect(await findReason("2027-06-01")).toBeUndefined();
});

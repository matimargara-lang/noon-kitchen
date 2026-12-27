import { afterEach, expect, it, vi } from "vitest";
import { fetchHealth } from "./fetch-health.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubApiResponse(body: unknown, status: number): void {
  vi.stubGlobal("fetch", async () => Response.json(body, { status }));
}

it("devuelve el estado cuando todo funciona", async () => {
  stubApiResponse({ status: "ok", name: "Noon Kitchen" }, 200);

  expect(await fetchHealth()).toEqual({ status: "ok", name: "Noon Kitchen" });
});

it("entiende el aviso de que la base no responde", async () => {
  stubApiResponse({ status: "database_down", name: "Noon Kitchen" }, 503);

  expect(await fetchHealth()).toEqual({ status: "database_down", name: "Noon Kitchen" });
});

it("rechaza una respuesta que no es la acordada", async () => {
  stubApiResponse({ estado: "bien" }, 200);

  await expect(fetchHealth()).rejects.toMatchObject({ name: "ZodError" });
});

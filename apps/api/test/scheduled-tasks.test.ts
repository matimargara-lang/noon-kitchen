import { readFile } from "node:fs/promises";
import type { Dish } from "@noon-kitchen/contracts";
import { afterAll, beforeAll, expect, it } from "vitest";
import { startTestApp, type TestApp } from "./test-app.js";

let demo: TestApp;
let regular: TestApp;

beforeAll(async () => {
  demo = await startTestApp("tareas-demo", { isDemo: true });
  regular = await startTestApp("tareas");
});

afterAll(async () => {
  await Promise.all([demo.close(), regular.close()]);
});

/** Las direcciones que Vercel va a llamar, tal como están en `vercel.json`. */
async function readScheduledPaths(): Promise<string[]> {
  const file = await readFile(new URL("../../../vercel.json", import.meta.url), "utf8");
  const { schedules } = JSON.parse(file) as { schedules: Record<string, { path: string }> };
  return Object.values(schedules).map(({ path }) => path.replace("/api/", ""));
}

it("todas las tareas de vercel.json existen y aceptan la clave", async () => {
  const paths = await readScheduledPaths();
  expect(paths).toHaveLength(5);

  // De a una: la que renueva la demo vacía las tablas, y corre a la madrugada, sin las otras.
  for (const path of paths) expect((await demo.runTask(path)).status).toBe(204);
});

it("ninguna tarea acepta un pedido sin la clave, ni siquiera del administrador", async () => {
  const paths = await readScheduledPaths();

  const responses = await Promise.all(
    paths.map((path) => demo.request(path, { method: "POST", cookie: demo.adminCookie })),
  );

  expect(responses.map((response) => response.status)).toEqual(paths.map(() => 401));
});

it("la renovación deja solo los platos de ejemplo", async () => {
  await demo.runTask("tasks/renew-demo");

  const entry = await demo.request("demo/session", { method: "POST", body: { role: "admin" } });
  const dishes = await demo.request("dishes", { cookie: demo.cookieOf(entry) });
  expect((await dishes.json()) as Dish[]).toHaveLength(6);
});

it("sin el modo demo no hay renovación que pueda borrar los datos", async () => {
  expect((await regular.runTask("tasks/renew-demo")).status).toBe(404);
});

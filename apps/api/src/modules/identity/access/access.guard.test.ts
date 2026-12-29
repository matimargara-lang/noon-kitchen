import "reflect-metadata";
import { roleSchema, type Role } from "@noon-kitchen/contracts";
import { Controller, Get, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { afterAll, beforeAll, expect, it } from "vitest";
import { DatabaseModule } from "../../../shared/database/index.js";
import { AllowRoles, Public, SchedulerOnly } from "../../../shared/auth/index.js";
import { IdentityModule } from "../index.js";
import { SESSION_READER, type SessionReader } from "./session-reader.js";

@Controller()
class ExampleController {
  @Public()
  @Get("menu")
  menu(): string {
    return "menú";
  }

  @AllowRoles("admin")
  @Get("reports")
  reports(): string {
    return "reportes";
  }

  @AllowRoles("counter", "admin")
  @Get("pickups")
  pickups(): string {
    return "retiros";
  }

  @SchedulerOnly()
  @Get("task")
  task(): string {
    return "tarea";
  }

  @Get("forgotten")
  forgotten(): string {
    return "alguien olvidó decir quién puede entrar";
  }
}

/** Solo para tests: el rol viene escrito en el pedido. */
const headerSessionReader: SessionReader = {
  async read(headers) {
    const role = roleSchema.safeParse(headers["x-test-role"]);
    return role.success ? { id: "persona-de-prueba", role: role.data } : null;
  },
};

let app: INestApplication;
let url: string;

beforeAll(async () => {
  const testingModule = await Test.createTestingModule({
    imports: [DatabaseModule, IdentityModule],
    controllers: [ExampleController],
  })
    .overrideProvider(SESSION_READER)
    .useValue(headerSessionReader)
    .compile();
  app = testingModule.createNestApplication();
  await app.listen(0);
  url = await app.getUrl();
});

afterAll(async () => {
  await app.close();
});

async function statusOf(path: string, role?: Role): Promise<number> {
  const response = await fetch(`${url}/${path}`, { headers: role ? { "x-test-role": role } : {} });
  return response.status;
}

it("deja ver una ruta pública sin iniciar sesión", async () => {
  expect(await statusOf("menu")).toBe(200);
});

it("pide iniciar sesión en una ruta con permisos", async () => {
  expect(await statusOf("reports")).toBe(401);
});

it("no deja entrar a los reportes a quien no es administrador", async () => {
  expect(await statusOf("reports", "customer")).toBe(403);
  expect(await statusOf("reports", "counter")).toBe(403);
  expect(await statusOf("reports", "kitchen")).toBe(403);
});

it("deja entrar a los reportes al administrador", async () => {
  expect(await statusOf("reports", "admin")).toBe(200);
});

it("deja entrar a cualquiera de los roles permitidos", async () => {
  expect(await statusOf("pickups", "counter")).toBe(200);
  expect(await statusOf("pickups", "admin")).toBe(200);
  expect(await statusOf("pickups", "customer")).toBe(403);
});

it("deja correr una tarea solo con su clave, y no al administrador", async () => {
  const headers = { authorization: "Bearer clave-de-las-tareas" };

  expect((await fetch(`${url}/task`, { headers })).status).toBe(200);
  expect(await statusOf("task")).toBe(401);
  expect(await statusOf("task", "admin")).toBe(401);
});

it("cierra una ruta que no dice quién puede usarla, incluso al administrador", async () => {
  expect(await statusOf("forgotten")).toBe(401);
  expect(await statusOf("forgotten", "admin")).toBe(403);
});

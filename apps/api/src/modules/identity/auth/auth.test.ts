import "reflect-metadata";
import { Controller, Get, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { afterAll, beforeAll, expect, it } from "vitest";
import { AllowRoles } from "../../../shared/auth/index.js";
import { createDatabase, DatabaseModule } from "../../../shared/database/index.js";
import { readEnv } from "../../../shared/config/env.js";
import { createAdmin } from "../accounts/create-admin.js";
import { createAddress } from "../../../../test/test-app.js";
import { IdentityModule } from "../index.js";

@Controller()
class ExampleController {
  @AllowRoles("customer")
  @Get("my-orders")
  myOrders(): string {
    return "mis pedidos";
  }

  @AllowRoles("admin")
  @Get("reports")
  reports(): string {
    return "reportes";
  }
}

const WEB_URL = "http://localhost:5173";
const PASSWORD = "contraseña-de-prueba";

let app: INestApplication;
let url: string;

beforeAll(async () => {
  const testingModule = await Test.createTestingModule({
    imports: [DatabaseModule, IdentityModule],
    controllers: [ExampleController],
  }).compile();
  app = testingModule.createNestApplication();
  app.setGlobalPrefix("api");
  app.enableShutdownHooks();
  await app.listen(0);
  url = `${await app.getUrl()}/api`;
});

afterAll(async () => {
  await app.close();
});

function post(path: string, body: object, headers: Record<string, string> = {}): Promise<Response> {
  return fetch(`${url}/${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": createAddress(),
      origin: WEB_URL,
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

/** Lo que el navegador devuelve en cada pedido: solo el nombre y el valor de la cookie. */
function cookieOf(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

async function statusOf(path: string, cookie: string): Promise<number> {
  return (await fetch(`${url}/${path}`, { headers: { cookie } })).status;
}

it("deja con la sesión iniciada como cliente a quien se registra", async () => {
  const response = await post("auth/sign-up/email", {
    name: "Ana",
    email: "ana.registro@ejemplo.com",
    password: PASSWORD,
  });

  expect(response.status).toBe(200);
  expect(await statusOf("my-orders", cookieOf(response))).toBe(200);
  expect(await statusOf("reports", cookieOf(response))).toBe(403);
});

it("registra como cliente a quien intenta elegir ser administrador", async () => {
  const response = await post("auth/sign-up/email", {
    name: "Intruso",
    email: "intruso@ejemplo.com",
    password: PASSWORD,
    role: "admin",
  });

  expect(response.status).toBe(200);
  expect(await statusOf("reports", cookieOf(response))).toBe(403);
});

it("no deja cambiar el rol propio después de registrarse", async () => {
  const signUp = await post("auth/sign-up/email", {
    name: "Beto",
    email: "beto@ejemplo.com",
    password: PASSWORD,
  });
  const cookie = cookieOf(signUp);

  const update = await post("auth/update-user", { role: "admin" }, { cookie });

  expect(update.status).toBe(400);
  expect(await statusOf("reports", cookie)).toBe(403);
});

it("deja entrar a los reportes al administrador creado con el comando", async () => {
  const database = createDatabase(readEnv().DATABASE_URL);
  await createAdmin(database, { name: "Martín", email: "admin@ejemplo.com", password: PASSWORD });
  await database.$client.end();

  const response = await post("auth/sign-in/email", {
    email: "admin@ejemplo.com",
    password: PASSWORD,
  });

  expect(await statusOf("reports", cookieOf(response))).toBe(200);
});

it("guarda la sesión en una cookie que JavaScript no puede leer", async () => {
  const response = await post("auth/sign-up/email", {
    name: "Carla",
    email: "carla@ejemplo.com",
    password: PASSWORD,
  });

  const [cookie] = response.headers.getSetCookie();
  expect(cookie).toContain("HttpOnly");
  expect(cookie).toContain("SameSite=Lax");
});

it("rechaza una contraseña equivocada", async () => {
  await post("auth/sign-up/email", { name: "Dani", email: "dani@ejemplo.com", password: PASSWORD });

  const response = await post("auth/sign-in/email", {
    email: "dani@ejemplo.com",
    password: "otra-contraseña",
  });

  expect(response.status).toBe(401);
  expect(response.headers.getSetCookie()).toEqual([]);
});

it("deja sin efecto la cookie al cerrar la sesión", async () => {
  const signUp = await post("auth/sign-up/email", {
    name: "Eva",
    email: "eva@ejemplo.com",
    password: PASSWORD,
  });
  const cookie = cookieOf(signUp);

  await post("auth/sign-out", {}, { cookie });

  expect(await statusOf("my-orders", cookie)).toBe(401);
});

it("explica qué falta cuando los datos del registro no son válidos", async () => {
  const response = await post("auth/sign-up/email", {
    name: " ",
    email: "fede@ejemplo.com",
    password: "corta",
  });

  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({
    message: "Escribí el nombre. La contraseña necesita al menos 8 caracteres.",
  });
});

it("rechaza un pedido que viene de otra web", async () => {
  const response = await post(
    "auth/sign-in/email",
    { email: "admin@ejemplo.com", password: PASSWORD },
    { origin: "https://sitio-del-atacante.com" },
  );

  expect(response.status).toBe(403);
});

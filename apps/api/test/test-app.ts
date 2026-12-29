import "reflect-metadata";
import type { Type } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { sql } from "drizzle-orm";
import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/configure-app.js";
import { createAdmin } from "../src/modules/identity/accounts/create-admin.js";
import { readEnv } from "../src/shared/config/env.js";
import { EMAIL_SENDER, type Email, type EmailSender } from "../src/modules/notifications/index.js";
import { createDatabase, DATABASE, type Database } from "../src/shared/database/index.js";

const WEB_URL = "http://localhost:5173";
const PASSWORD = "contraseña-de-prueba";

interface RequestOptions {
  method?: string;
  body?: object;
  cookie?: string;
  origin?: string;
}

/** La aplicación completa, encendida para un archivo de tests. */
export interface TestApp {
  request: (path: string, options?: RequestOptions) => Promise<Response>;
  /** Un servicio de la aplicación, para probarlo sin pasar por la red. */
  get: <Service>(token: Type<Service> | symbol) => Service;
  /** Los emails que se habrían enviado. */
  sentEmails: Email[];
  cookieOf: (response: Response) => string;
  adminCookie: string;
  customerCookie: string;
  close: () => Promise<void>;
}

/**
 * Enciende la aplicación con un administrador y un cliente, en una base propia que se llama `name`:
 * los archivos corren a la vez, y lo que configura uno no puede cambiarles el resultado a los demás.
 */
export async function startTestApp(name: string): Promise<TestApp> {
  process.env.DATABASE_URL = await copyDatabase(name);
  const sentEmails: Email[] = [];
  const emailSender: EmailSender = {
    send: (email) => {
      sentEmails.push(email);
      return Promise.resolve();
    },
  };
  const testingModule = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(EMAIL_SENDER)
    .useValue(emailSender)
    .compile();
  const app = testingModule.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.listen(0);
  const url = `${await app.getUrl()}/api`;

  function request(path: string, options: RequestOptions = {}): Promise<Response> {
    const { method = "GET", body, cookie = "", origin = WEB_URL } = options;
    return fetch(`${url}/${path}`, {
      method,
      headers: { "content-type": "application/json", origin, cookie },
      body: body && JSON.stringify(body),
    });
  }

  const adminEmail = `admin.${name}@ejemplo.com`;
  await createAdmin(app.get<Database>(DATABASE), {
    name: "Martín",
    email: adminEmail,
    password: PASSWORD,
  });
  const signIn = await request("auth/sign-in/email", {
    method: "POST",
    body: { email: adminEmail, password: PASSWORD },
  });
  const signUp = await request("auth/sign-up/email", {
    method: "POST",
    body: { name: "Ana", email: `ana.${name}@ejemplo.com`, password: PASSWORD },
  });

  return {
    request,
    get: (token) => app.get(token),
    sentEmails,
    cookieOf,
    adminCookie: cookieOf(signIn),
    customerCookie: cookieOf(signUp),
    close: () => app.close(),
  };
}

/** Copia la base que preparó `database.setup.ts` y devuelve la dirección de la copia. */
async function copyDatabase(name: string): Promise<string> {
  const url = new URL(readEnv().DATABASE_URL);
  const template = url.pathname.slice(1);
  // Se copia desde otra base: PostgreSQL no copia una que tenga conexiones abiertas.
  url.pathname = "/postgres";
  const server = createDatabase(url.href);
  await server.execute(
    sql`create database ${sql.identifier(name)} template ${sql.identifier(template)}`,
  );
  await server.$client.end();
  url.pathname = `/${name}`;
  return url.href;
}

/** Un JPEG mínimo en base64. `mark` lo distingue de otro. */
export function createPhoto(mark: number, size = 100): string {
  const bytes = Buffer.alloc(size, mark);
  bytes.set([0xff, 0xd8, 0xff]);
  return bytes.toString("base64");
}

/** Lo que el navegador devuelve en cada pedido: solo el nombre y el valor de la cookie. */
function cookieOf(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}
